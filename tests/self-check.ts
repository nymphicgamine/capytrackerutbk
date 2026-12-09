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
  previewNaturalLanguageFeedback,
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
  "/bank-materi",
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
  "/bank-materi",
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
for (const protectedPath of ["/", "/settings", "/onboarding", "/study-map", "/bank-materi"]) {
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

console.log("PASS: All Phase 1 self-checks succeeded.");
