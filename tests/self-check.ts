import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  decideAuthRoute,
  getSupabaseEnv,
  sanitizeNextPath,
} from "../src/lib/supabase/env.ts";
import {
  clampToWalkableFloor,
  filterOnlineAcceptedFriends,
} from "../src/lib/presence.ts";
import { computeLevelUp } from "../src/lib/progression.ts";
import {
  CURATED_QUESTIONS,
  CURATED_TOPICS,
  SUBTEST_REGIONS,
  computeUtbkScore,
} from "../src/lib/utbk-data.ts";
import { ALL_SUBMATERI } from "../src/lib/curriculum-153.ts";
import {
  DEFAULT_PLANNER_CONFIG,
  fallbackAdjustSchedule,
  generateSevenDayPlan,
  groupSessionsIntoSevenDays,
  makeDayLight15m,
  previewNaturalLanguageFeedback,
  pullExtraTopicToDay,
  shiftDayToRecharge,
  skipSessionAndPullNext,
} from "../src/lib/planner.ts";
import {
  NAV_DESTINATIONS,
  formatUtbkCountdown,
  xpForNextLevel,
} from "../src/lib/types.ts";

const ROOT = path.resolve(import.meta.dirname, "..");

// 1. Verify sanitizeNextPath blocks open redirects
assert.equal(sanitizeNextPath("/settings"), "/settings");
assert.equal(sanitizeNextPath("/onboarding"), "/onboarding");
assert.equal(sanitizeNextPath("https://evil.example"), "/");
assert.equal(sanitizeNextPath("//evil.example"), "/");
assert.equal(sanitizeNextPath("\\evil"), "/");
assert.equal(sanitizeNextPath(null, "/onboarding"), "/onboarding");

// 2. Verify Supabase env validation handles empty/placeholder values safely
const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

process.env.NEXT_PUBLIC_SUPABASE_URL = "";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "";
assert.equal(getSupabaseEnv().configured, false);

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://your-project-ref.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "your-anon-public-key";
assert.equal(getSupabaseEnv().configured, false);

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo12345.supabase.co/rest/v1/";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon_test_token_12345678901234567890";
assert.equal(getSupabaseEnv().configured, true);
assert.equal(getSupabaseEnv().url, "https://demo12345.supabase.co");

process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;

// 3. Verify all 10 navigation destinations exist (Phase 1 + Phase 2 Complete)
assert.equal(NAV_DESTINATIONS.length, 10);
const expectedRoutes = [
  "/",
  "/study-map",
  "/materials",
  "/question-bank",
  "/study-planner",
  "/analitik",
  "/habits",
  "/feynman-tutor",
  "/capybara-shop",
  "/settings",
];
assert.deepEqual(
  NAV_DESTINATIONS.map((d) => d.href),
  expectedRoutes
);
assert.equal(xpForNextLevel(1), 100);

// 4. Verify supabase/schema.sql enforces RLS & clean Level 1 / 0 XP / 0 Coins / 0 Streak defaults
const schemaSql = fs.readFileSync(
  path.join(ROOT, "supabase", "schema.sql"),
  "utf8"
);
for (const table of ["profiles", "user_progression", "capybara_state"]) {
  assert.match(
    schemaSql,
    new RegExp(`alter table public\\.${table} enable row level security;`, "i"),
    `Missing RLS enablement on ${table}`
  );
  assert.match(
    schemaSql,
    new RegExp(
      `grant select, insert, update, delete on table public\\.${table} to authenticated;`,
      "i"
    ),
    `Missing authenticated table GRANT on ${table}`
  );
}
assert.match(schemaSql, /level integer not null default 1/i);
assert.match(schemaSql, /xp integer not null default 0/i);
assert.match(schemaSql, /coins integer not null default 0/i);
assert.match(schemaSql, /streak integer not null default 0/i);
assert.match(schemaSql, /auth\.uid\(\)/i);

// 5. Verify no service_role key or hardcoded JWT exists in src/
function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

for (const file of walkFiles(path.join(ROOT, "src"))) {
  const content = fs.readFileSync(file, "utf8");
  assert.equal(
    /SUPABASE_SERVICE_ROLE|service_role_key/i.test(content),
    false,
    `Service role reference leaked in ${file}`
  );
  assert.equal(
    /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\./.test(content),
    false,
    `Hardcoded JWT detected in ${file}`
  );
  assert.equal(
    /backdrop-blur/.test(content),
    false,
    `Heavy backdrop-blur filter found in ${file}`
  );
  assert.equal(
    /\p{Extended_Pictographic}/u.test(content),
    false,
    `Unicode OS emoji detected in ${file}`
  );
  assert.equal(
    /\bwindow\.(confirm|alert)\s*\(/.test(content),
    false,
    `Native window.confirm/alert detected in ${file}`
  );
  assert.equal(
    /neurodivergent/i.test(content),
    false,
    `Prohibited UI term detected in ${file}`
  );
  assert.equal(
    /grid-cols-4\b/.test(content),
    false,
    `Cramped grid-cols-4 detected in ${file}`
  );
}

// 9. Verify React.memo on IsometricCabinSvg & Target Exam field removal
const cabinSvgSource = fs.readFileSync(
  path.join(ROOT, "src", "components", "IsometricCabinSvg.tsx"),
  "utf8"
);
assert.match(cabinSvgSource, /React\.memo/);

for (const formPath of [
  path.join(ROOT, "src", "app", "onboarding", "OnboardingForm.tsx"),
  path.join(ROOT, "src", "app", "settings", "SettingsForm.tsx"),
]) {
  const src = fs.readFileSync(formPath, "utf8");
  assert.equal(/Target Exam/.test(src), false, `Target Exam still present in ${formPath}`);
}

// 10. Verify UTBK H-Days countdown & reminder formatter
const fixedNow = new Date("2026-12-09T10:00:00");
const futureCd = formatUtbkCountdown("2027-04-30", 60, fixedNow);
assert.equal(futureCd.daysRemaining, 142);
assert.equal(futureCd.badgeText, "H-142 menuju UTBK");
assert.equal(
  futureCd.reminderText,
  "H-142 menuju UTBK • Jangan lupa target 60m hari ini!"
);

const todayCd = formatUtbkCountdown("2026-12-09", 90, fixedNow);
assert.equal(todayCd.daysRemaining, 0);
assert.match(todayCd.badgeText, /Hari H UTBK/);

const unsetCd = formatUtbkCountdown(null, 45, fixedNow);
assert.equal(unsetCd.isUnset, true);
assert.match(unsetCd.reminderText, /45m/);

// 11. Verify isometric walkable floor clamping keeps Capybara off walls & out-of-bounds
const clampedTop = clampToWalkableFloor(50, 10);
assert.equal(clampedTop.x, 50);
assert.equal(clampedTop.y, 60);

const clampedFarLeft = clampToWalkableFloor(2, 50);
assert.equal(clampedFarLeft.x, 16);
assert.ok(clampedFarLeft.y >= 78);

const clampedBottom = clampToWalkableFloor(99, 99);
assert.equal(clampedBottom.x, 82);
assert.equal(clampedBottom.y, 88);

// 12. Verify Phase 2 SQL migration RLS, grants, FK indexes, and schema reload
const phase2Sql = fs.readFileSync(
  path.join(ROOT, "supabase", "phase2_migration.sql"),
  "utf8"
);
for (const table of ["user_materials", "shared_materials", "exam_attempts"]) {
  assert.match(
    phase2Sql,
    new RegExp(`alter table public\\.${table} enable row level security;`, "i"),
    `Missing RLS on ${table}`
  );
  assert.match(
    phase2Sql,
    new RegExp(
      `grant select, insert, update, delete on table public\\.${table} to authenticated;`,
      "i"
    ),
    `Missing GRANT on ${table}`
  );
}
assert.match(phase2Sql, /notify pgrst, 'reload schema';/i);

// 13. Verify Phase 2 progression math, UTBK scoring, 7 subtests coverage, and READY badges
const lvl = computeLevelUp(1, 90, 0, 25, 10);
assert.equal(lvl.level, 2);
assert.equal(lvl.xp, 15);
assert.equal(lvl.coins, 10);
assert.equal(lvl.leveledUp, true);

assert.equal(computeUtbkScore(7, 10), 700);
assert.equal(SUBTEST_REGIONS.length, 7);
for (const reg of SUBTEST_REGIONS) {
  assert.ok(
    CURATED_TOPICS.some((t) => t.subtest === reg.code),
    `Missing curated topics for ${reg.code}`
  );
  assert.ok(
    CURATED_QUESTIONS.some((q) => q.subtest === reg.code),
    `Missing curated questions for ${reg.code}`
  );
}

for (const activeHref of [
  "/study-map",
  "/materials",
  "/question-bank",
  "/study-planner",
  "/analitik",
]) {
  const nav = NAV_DESTINATIONS.find((d) => d.href === activeHref);
  assert.equal(nav?.badge, "READY", `Expected READY badge for ${activeHref}`);
}

// 14. Verify full 153-submateri UTBK curriculum counts
assert.equal(ALL_SUBMATERI.length, 153);
assert.equal(
  ALL_SUBMATERI.filter((s) => s.playlistId === "matematika-dasar").length,
  51
);
assert.equal(
  ALL_SUBMATERI.filter((s) => s.playlistId === "logika-dasar").length,
  49
);
assert.equal(
  ALL_SUBMATERI.filter((s) => s.playlistId === "bahasa-inggris").length,
  15
);
assert.equal(
  ALL_SUBMATERI.filter((s) => s.playlistId === "bhs-indonesia-dasar").length,
  38
);

// 15. Verify 7-day Study Planner generator & natural-language feedback preview
const samplePlan = generateSevenDayPlan(
  DEFAULT_PLANNER_CONFIG,
  {},
  new Date("2026-12-07T08:00:00")
);
assert.ok(samplePlan.length >= 7);
const nlPreview = previewNaturalLanguageFeedback(
  "libur hari Jumat, mulai jam 19:30, sesi 25 menit, fokus matematika",
  DEFAULT_PLANNER_CONFIG,
  {},
  new Date("2026-12-07T08:00:00")
);
assert.equal(nlPreview.nextConfig.restDay, "Jumat");
assert.equal(nlPreview.nextConfig.startTime, "19:30");
assert.equal(nlPreview.nextConfig.sessionDurationMins, 25);
assert.equal(nlPreview.nextConfig.focusPlaylist, "matematika-dasar");
assert.ok(nlPreview.summary.length > 0);
assert.ok(nlPreview.changes.length >= 4);
assert.ok(nlPreview.nextSessions.length > 0);

// 15b. Verify casual Indonesian fallback preserves completed sessions & parses slang
const baseDay = new Date("2026-12-07T08:00:00");
const withDone = samplePlan.map((s, idx) =>
  idx === 0 ? { ...s, completed: true } : s
);
const magerTomorrow = fallbackAdjustSchedule(
  "besok mager banget dikitin dong",
  DEFAULT_PLANNER_CONFIG,
  withDone,
  {},
  baseDay
);
assert.ok(
  magerTomorrow.nextSessions.some((s) => s.id === withDone[0].id && s.completed),
  "Completed session must never be lost"
);
const tomorrowSessions = magerTomorrow.nextSessions.filter(
  (s) => s.dateIso === "2026-12-08"
);
assert.equal(tomorrowSessions.length, 1);
assert.equal(tomorrowSessions[0].durationMins, 25);

const nightShift = fallbackAdjustSchedule(
  "jam belajarnya pindah malem jam 8 dan rabu ada TO akbar jd libur",
  DEFAULT_PLANNER_CONFIG,
  withDone,
  {},
  baseDay
);
assert.equal(nightShift.nextConfig.startTime, "20:00");
assert.equal(nightShift.nextConfig.restDay, "Rabu");

// 15c. Verify shiftDayToRecharge shifts uncompleted sessions to next available day(s)
const mondayDate = new Date("2026-12-07T08:00:00");
const weekBuckets = groupSessionsIntoSevenDays(withDone, mondayDate).slice(0, 7);
const mondayIso = weekBuckets[0].dateIso;
const mondayUncompletedCount = withDone.filter(
  (s) => s.dateIso === mondayIso && !s.completed
).length;
const rechargeRes = shiftDayToRecharge(
  withDone,
  mondayIso,
  weekBuckets,
  DEFAULT_PLANNER_CONFIG,
  []
);
assert.equal(rechargeRes.shiftedCount, mondayUncompletedCount);
assert.ok(rechargeRes.nextRechargeDates.includes(mondayIso));
assert.equal(
  rechargeRes.nextSessions.filter((s) => s.dateIso === mondayIso && !s.completed).length,
  0
);
assert.ok(
  rechargeRes.nextSessions.some((s) => s.id === withDone[0].id && s.completed),
  "Completed session on recharge day must stay"
);

// 16. Verify phase2_complete_migration.sql enforces RLS, (select auth.uid()), GRANTs, and schema reload
const phase2CompleteSql = fs.readFileSync(
  path.join(ROOT, "supabase", "phase2_complete_migration.sql"),
  "utf8"
);
for (const table of [
  "question_sources",
  "generated_questions",
  "user_submateri_progress",
  "study_plans",
  "tryout_logs",
  "cabin_messages",
  "private_messages",
]) {
  assert.match(
    phase2CompleteSql,
    new RegExp(`alter table public\\.${table} enable row level security;`, "i"),
    `Missing RLS on ${table}`
  );
  assert.match(
    phase2CompleteSql,
    new RegExp(`grant .* on table public\\.${table} to authenticated;`, "i"),
    `Missing GRANT on ${table}`
  );
}
assert.match(phase2CompleteSql, /\(select auth\.uid\(\)\)/i);
assert.match(phase2CompleteSql, /notify pgrst, 'reload schema';/i);

// 7. Verify friends_migration.sql & schema.sql enforce RLS, FK indexes, and add_friend_by_code RPC
const friendsMigrationSql = fs.readFileSync(
  path.join(ROOT, "supabase", "friends_migration.sql"),
  "utf8"
);
assert.match(friendsMigrationSql, /alter table public\.friendships enable row level security;/i);
assert.match(friendsMigrationSql, /idx_friendships_user_id/i);
assert.match(friendsMigrationSql, /idx_friendships_friend_id/i);
assert.match(friendsMigrationSql, /idx_profiles_friend_code/i);
assert.match(friendsMigrationSql, /create or replace function public\.add_friend_by_code/i);
assert.match(friendsMigrationSql, /\(select auth\.uid\(\)\)/i);

// 8. Verify Pony Town online-only friend presence filter
const accepted = new Set(["friend-1", "friend-offline"]);
const online = filterOnlineAcceptedFriends(
  {
    "me-id": [{ userId: "me-id", displayName: "Me", capybaraName: "Buba", statusText: "Exam Mode" }],
    "friend-1": [{ userId: "friend-1", displayName: "Raka", capybaraName: "Yuzu", statusText: "Studying PK..." }],
    "stranger-99": [{ userId: "stranger-99", displayName: "Random", capybaraName: "Ghost", statusText: "Hi" }],
  },
  "me-id",
  accepted
);
assert.equal(online.length, 1);
assert.equal(online[0].userId, "friend-1");
assert.equal(online[0].statusText, "Studying PK...");

// When friend leaves / goes offline, room returns 0 guest capybaras
const afterLeave = filterOnlineAcceptedFriends(
  {
    "me-id": [{ userId: "me-id", displayName: "Me", capybaraName: "Buba", statusText: "Chilling in The Burrow" }],
  },
  "me-id",
  accepted
);
assert.equal(afterLeave.length, 0);

// 6. Verify route-protection logic redirects unauthenticated users and handles auth pages
for (const protectedPath of ["/", "/settings", "/onboarding", "/study-map", "/materials", "/bank-materi"]) {
  const unconfigured = decideAuthRoute(protectedPath, false, false);
  assert.equal(unconfigured.action, "redirect");
  const unauthed = decideAuthRoute(protectedPath, true, false);
  assert.equal(unauthed.action, "redirect");
  if (unauthed.action === "redirect") {
    assert.equal(unauthed.pathname, "/login");
  }
  const authed = decideAuthRoute(protectedPath, true, true);
  assert.equal(authed.action, "allow");
}

for (const authPage of ["/login", "/signup", "/forgot-password"]) {
  assert.equal(decideAuthRoute(authPage, true, false).action, "allow");
  const authedOnLogin = decideAuthRoute(authPage, true, true);
  assert.equal(authedOnLogin.action, "redirect");
  if (authedOnLogin.action === "redirect") {
    assert.equal(authedOnLogin.pathname, "/");
  }
}
// Authenticated password-recovery user must remain allowed on /reset-password
assert.equal(decideAuthRoute("/reset-password", true, true).action, "allow");

import {
  UTBK_2026_META,
  UTBK_2026_SUBMATERI,
  UTBK_CLUSTERS,
  UTBK_SECTIONS,
  UTBK_SUBTESTS,
} from "../src/data/utbk2026Data.ts";

// 17. Verify UTBK-SNBT 2026 complete curriculum seed invariants
assert.equal(UTBK_2026_META.totalQuestions, 160);
assert.equal(UTBK_2026_META.totalMinutes, 195);
assert.equal(UTBK_SUBTESTS.length, 7);
const tpsSubs = UTBK_SUBTESTS.filter((s) => s.cluster === "TPS");
const lbmSubs = UTBK_SUBTESTS.filter((s) => s.cluster === "LBM");
assert.equal(tpsSubs.length, 4);
assert.equal(lbmSubs.length, 3);
assert.equal(
  tpsSubs.reduce((acc, s) => acc + s.questionCount, 0),
  UTBK_CLUSTERS.TPS.totalQuestions
);
assert.equal(
  tpsSubs.reduce((acc, s) => acc + s.durationMinutes, 0),
  UTBK_CLUSTERS.TPS.totalMinutes
);
assert.equal(
  lbmSubs.reduce((acc, s) => acc + s.questionCount, 0),
  UTBK_CLUSTERS.LBM.totalQuestions
);
assert.equal(
  lbmSubs.reduce((acc, s) => acc + s.durationMinutes, 0),
  UTBK_CLUSTERS.LBM.totalMinutes
);
assert.equal(UTBK_SECTIONS.length, 8);
const uniqueSubIds = new Set(UTBK_2026_SUBMATERI.map((i) => i.id));
assert.equal(uniqueSubIds.size, UTBK_2026_SUBMATERI.length);
const defaultDoneItems = UTBK_2026_SUBMATERI.filter(
  (i) => i.defaultStatus === "Selesai"
);
assert.equal(defaultDoneItems.length, 4);
assert.ok(
  defaultDoneItems.every(
    (i) => i.topicGroup === "Sistem Bilangan & Aritmetika Dasar"
  )
);

import {
  BLIND_BOX_TIERS,
  ENGLISH_BREAKFAST_SNIPPETS,
  FEYNMAN_SUBTESTS,
  KBBI_BAKU_PAIRS,
  getPlantStage,
  rollBlindBox,
} from "../src/lib/phase3-data.ts";

// 18. Verify Phase 3 Blind Box 50% duplicate refund, Growth Garden stages, RLS migration & Gemini model
assert.equal(BLIND_BOX_TIERS.length, 3);
assert.deepEqual(
  BLIND_BOX_TIERS.map((t) => t.cost),
  [50, 120, 250]
);
const firstRoll = rollBlindBox(BLIND_BOX_TIERS[2], [], () => 0.01);
assert.equal(firstRoll.isDuplicate, false);
assert.equal(firstRoll.refundCoins, 0);
const dupRoll = rollBlindBox(BLIND_BOX_TIERS[2], [firstRoll.item.id], () => 0.01);
assert.equal(dupRoll.isDuplicate, true);
assert.equal(dupRoll.refundCoins, 125);

assert.equal(getPlantStage(0), "benih");
assert.equal(getPlantStage(2), "tunas");
assert.equal(getPlantStage(4), "mekar");
assert.equal(FEYNMAN_SUBTESTS.length, 7);
assert.ok(KBBI_BAKU_PAIRS.length >= 15, "Need at least 15 KBBI Baku pairs");
assert.ok(
  ENGLISH_BREAKFAST_SNIPPETS.every((s) => Boolean(s.translation && s.translation.length > 10)),
  "All LBE snippets need Indonesian translation"
);

// 19. Verify new planner quick actions & casual Indonesian intents
const skipRes = skipSessionAndPullNext(withDone, mondayIso, weekBuckets, DEFAULT_PLANNER_CONFIG, {});
assert.ok(skipRes.pulledTitle.length > 0);
const light15Res = makeDayLight15m(withDone, mondayIso, weekBuckets, DEFAULT_PLANNER_CONFIG);
assert.equal(
  light15Res.nextSessions.filter((s) => s.dateIso === mondayIso && !s.completed).length <= 1,
  true
);
const boostRes = pullExtraTopicToDay(withDone, mondayIso, weekBuckets, DEFAULT_PLANNER_CONFIG, {});
assert.ok(boostRes.pulledTitle.length > 0);
const lusaRes = fallbackAdjustSchedule(
  "besok ada acara keluarga geser ke lusa ya",
  DEFAULT_PLANNER_CONFIG,
  withDone,
  {},
  baseDay
);
assert.ok(lusaRes.nextSessions.some((s) => s.dateIso === "2026-12-09"));
const lbeFocusRes = fallbackAdjustSchedule(
  "hari ini pengen fokus LBE sama bacaan aja",
  DEFAULT_PLANNER_CONFIG,
  withDone,
  {},
  baseDay
);
assert.ok(lbeFocusRes.summary.includes("LBE"));

for (const href of ["/habits", "/feynman-tutor", "/capybara-shop"]) {
  const nav = NAV_DESTINATIONS.find((d) => d.href === href);
  assert.equal(nav?.badge, "READY", `Expected READY badge for ${href}`);
}

const phase3Sql = fs.readFileSync(
  path.join(ROOT, "supabase", "phase3_migration.sql"),
  "utf8"
);
for (const table of ["daily_habit_logs", "user_vocabulary", "feynman_sessions"]) {
  assert.match(
    phase3Sql,
    new RegExp(`alter table public\\.${table} enable row level security;`, "i"),
    `Missing RLS on ${table}`
  );
  assert.match(
    phase3Sql,
    new RegExp(`grant .* on table public\\.${table} to authenticated;`, "i"),
    `Missing GRANT on ${table}`
  );
}
assert.match(phase3Sql, /notify pgrst, 'reload schema';/i);

for (const apiFile of [
  path.join(ROOT, "src", "app", "api", "feynman", "route.ts"),
  path.join(ROOT, "src", "app", "api", "generate-questions", "route.ts"),
  path.join(ROOT, "src", "app", "api", "adjust-schedule", "route.ts"),
]) {
  const src = fs.readFileSync(apiFile, "utf8");
  assert.match(src, /gemini-3\.8-flash/, `Missing gemini-3.8-flash in ${apiFile}`);
  assert.equal(/gemini-2\.0-flash|gemini-1\.5-flash/.test(src), false, `Deprecated Gemini model in ${apiFile}`);
}

console.log("PASS: All Phase 1-3 & UTBK 2026 self-checks succeeded.");
