import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { callGemini, getGeminiKey } from "@/lib/gemini";
import { ALL_SUBMATERI, type PlaylistId } from "@/lib/curriculum-153";
import {
  DAYS_OF_WEEK,
  DEFAULT_PLANNER_CONFIG,
  fallbackAdjustSchedule,
  generateSevenDayPlan,
  groupSessionsIntoSevenDays,
  makeDayLight15m,
  shiftDayToRecharge,
  skipSessionAndPullNext,
  type DayName,
  type PlannedSession,
  type PlannerConfig,
} from "@/lib/planner";
import type { UnderstandingLevel } from "@/lib/types";

export const maxDuration = 60;

const VALID_PLAYLISTS = new Set<string>([
  "matematika-dasar",
  "logika-dasar",
  "bahasa-inggris",
  "bhs-indonesia-dasar",
]);

const SUBMATERI_BY_ID = new Map(ALL_SUBMATERI.map((s) => [s.id, s]));

function sanitizeConfig(
  raw: unknown,
  fallback: PlannerConfig
): PlannerConfig {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  const dur = Number(r.sessionDurationMins);
  const validDur = dur === 25 || dur === 40 || dur === 50 || dur === 60
    ? dur
    : fallback.sessionDurationMins;
  const restCandidate = String(r.restDay ?? fallback.restDay);
  const validRest: DayName | "None" =
    restCandidate === "None" || DAYS_OF_WEEK.includes(restCandidate as DayName)
      ? (restCandidate as DayName | "None")
      : fallback.restDay;
  const focusCandidate = String(r.focusPlaylist ?? fallback.focusPlaylist);
  const validFocus: PlaylistId | "ALL" =
    focusCandidate === "ALL" || VALID_PLAYLISTS.has(focusCandidate)
      ? (focusCandidate as PlaylistId | "ALL")
      : fallback.focusPlaylist;
  const timeStr = String(r.startTime ?? fallback.startTime).trim();
  const validTime = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : fallback.startTime;

  return {
    weekdayHours: Math.min(8, Math.max(0.5, Number(r.weekdayHours) || fallback.weekdayHours)),
    weekendHours: Math.min(10, Math.max(0.5, Number(r.weekendHours) || fallback.weekendHours)),
    sessionDurationMins: validDur,
    startTime: validTime,
    restDay: validRest,
    focusPlaylist: validFocus,
  };
}

function sanitizeUpdatedDays(
  rawDays: unknown,
  existingCompleted: PlannedSession[]
): PlannedSession[] | null {
  if (!Array.isArray(rawDays)) return null;

  const out: PlannedSession[] = [];
  const seenCompletedIds = new Set<string>();

  for (let dIdx = 0; dIdx < rawDays.length; dIdx++) {
    const dayObj = rawDays[dIdx];
    if (!dayObj || typeof dayObj !== "object") continue;
    const rec = dayObj as Record<string, unknown>;
    const dateIso = String(rec.dateIso ?? "").trim();
    const dayLabel = String(rec.dayLabel ?? "Senin").trim() as DayName;
    const dayIndex = Number.isInteger(rec.dayIndex) ? Number(rec.dayIndex) : dIdx;
    const rawSessions = Array.isArray(rec.sessions) ? rec.sessions : [];

    for (let sIdx = 0; sIdx < rawSessions.length; sIdx++) {
      const s = rawSessions[sIdx];
      if (!s || typeof s !== "object") continue;
      const sr = s as Record<string, unknown>;
      const subId = String(sr.submateriId ?? "").trim();
      const catalogItem = SUBMATERI_BY_ID.get(subId);

      const id = String(sr.id ?? `ai-${dateIso}-${sIdx}`).trim();
      const startTime = /^\d{2}:\d{2}$/.test(String(sr.startTime ?? ""))
        ? String(sr.startTime)
        : "19:00";
      const durationMins = Math.min(
        90,
        Math.max(15, Number(sr.durationMins) || 40)
      );
      const playlistId: PlaylistId = catalogItem
        ? catalogItem.playlistId
        : VALID_PLAYLISTS.has(String(sr.playlistId))
          ? (String(sr.playlistId) as PlaylistId)
          : "matematika-dasar";
      const title = catalogItem
        ? catalogItem.title
        : String(sr.title ?? "Latihan UTBK").trim().slice(0, 120);
      const playlistName = catalogItem
        ? catalogItem.playlistName
        : String(sr.playlistName ?? "Matematika Dasar").trim();
      const completed = Boolean(sr.completed);

      if (completed) seenCompletedIds.add(id);

      out.push({
        id,
        dayIndex,
        dayLabel: DAYS_OF_WEEK.includes(dayLabel) ? dayLabel : "Senin",
        dateIso: /^\d{4}-\d{2}-\d{2}$/.test(dateIso)
          ? dateIso
          : String(sr.dateIso ?? ""),
        startTime,
        durationMins,
        submateriId: catalogItem ? catalogItem.id : subId || "custom",
        title,
        playlistId,
        playlistName,
        completed,
      });
    }
  }

  // Guarantee zero loss of completed sessions
  for (const done of existingCompleted) {
    if (!seenCompletedIds.has(done.id)) {
      out.unshift(done);
    }
  }

  return out;
}

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) return fail("Supabase belum dikonfigurasi di server.", 500);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return fail("Sesi berakhir. Silakan login lagi.", 401);

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!isRecord(parsed)) return fail("Body JSON tidak valid.", 400);
    body = parsed;
  } catch {
    return fail("Body JSON tidak valid.", 400);
  }

  const feedbackText = String(body.feedbackText ?? "").trim().slice(0, 500);
  if (!feedbackText) return fail("Tulis dulu perubahan jadwal yang kamu mau.", 400);

  // Client input is untrusted: sanitize config and drop non-object sessions
  // (a null entry used to crash `.filter((s) => s.completed)` -> HTML 500).
  const currentConfig = sanitizeConfig(body.config, DEFAULT_PLANNER_CONFIG);
  const currentSessions = (Array.isArray(body.sessions) ? body.sessions : []).filter(
    (s): s is PlannedSession => isRecord(s)
  );
  const statusMap = (isRecord(body.statusBySubmateriId)
    ? body.statusBySubmateriId
    : {}) as Record<string, UnderstandingLevel>;
  const completedSessions = currentSessions.filter((s) => s.completed);

  const fallbackResponse = () => {
    const fb = fallbackAdjustSchedule(feedbackText, currentConfig, currentSessions, statusMap);
    return NextResponse.json({
      ok: true,
      source: "fallback",
      summary: fb.summary,
      changes: fb.changes,
      nextConfig: fb.nextConfig,
      updatedDays: groupSessionsIntoSevenDays(fb.nextSessions),
      nextSessions: fb.nextSessions,
    });
  };

  const apiKey = getGeminiKey();
  if (!apiKey) return fallbackResponse();

  // Provide compact candidate submateri list so Gemini picks real 153-submateri entries
  const rank = (id: string) => {
    const st = statusMap[id] ?? "belum";
    if (st === "bingung") return 0;
    if (st === "belum") return 1;
    if (st === "cukup") return 2;
    return 3;
  };
  const candidates = [...ALL_SUBMATERI]
    .sort((a, b) => rank(a.id) - rank(b.id))
    .slice(0, 24)
    .map((s) => ({
      id: s.id,
      title: s.title,
      playlistId: s.playlistId,
    }));

  const currentDays = groupSessionsIntoSevenDays(currentSessions);
  const todayBucket = currentDays[0];

  const prompt = [
    "You are Capy, a casual, encouraging UTBK/SNBT study buddy inside CAPYTRACKER.",
    "Interpret the user's Indonesian/English schedule request and return compact JSON (<= 350 tokens).",
    "Never echo the full 7-day plan; return only config updates + action:",
    '- action: "none" | "rest_today" | "light_today" | "skip_today" | "regenerate"',
    '- pickSubmateriId: optional id from CANDIDATES if user asks for a specific topic today',
    'STRICT JSON: { "summary": "1-2 casual Indonesian sentences (no emoji)", "changes": ["bullet"], "action": "none|rest_today|light_today|skip_today|regenerate", "pickSubmateriId": string|null, "nextConfig": { "weekdayHours": number, "weekendHours": number, "sessionDurationMins": 25|40|50|60, "startTime": "HH:MM", "restDay": "Senin"|"Selasa"|"Rabu"|"Kamis"|"Jumat"|"Sabtu"|"Minggu"|"None", "focusPlaylist": "ALL"|"matematika-dasar"|"logika-dasar"|"bahasa-inggris"|"bhs-indonesia-dasar" } }',
    `USER: ${JSON.stringify(feedbackText)}`,
    `CONFIG: ${JSON.stringify(currentConfig)}`,
    `CANDIDATES: ${JSON.stringify(candidates)}`,
  ].join("\n");

  const r = await callGemini(apiKey, {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 600,
      responseMimeType: "application/json",
    },
  });
  if (!r.ok) return fallbackResponse();

  try {
    const parsed = JSON.parse(r.text || "{}") as Record<string, unknown>;
    const nextConfig = sanitizeConfig(parsed.nextConfig, currentConfig);
    const action = String(parsed.action ?? "none");
    const pickId = String(parsed.pickSubmateriId ?? "").trim();
    const pickedItem = SUBMATERI_BY_ID.get(pickId);

    let nextSessions = currentSessions;
    if (action === "rest_today" && todayBucket) {
      nextSessions = shiftDayToRecharge(
        currentSessions,
        todayBucket.dateIso,
        currentDays,
        nextConfig,
        []
      ).nextSessions;
    } else if (action === "light_today" && todayBucket) {
      nextSessions = makeDayLight15m(
        currentSessions,
        todayBucket.dateIso,
        currentDays,
        nextConfig
      ).nextSessions;
    } else if (action === "skip_today" && todayBucket) {
      nextSessions = skipSessionAndPullNext(
        currentSessions,
        todayBucket.dateIso,
        currentDays,
        nextConfig,
        statusMap
      ).nextSessions;
    } else if (action === "regenerate") {
      const fresh = generateSevenDayPlan(nextConfig, statusMap);
      const doneKeys = new Set(completedSessions.map((s) => `${s.dateIso}:${s.submateriId}`));
      nextSessions = [
        ...completedSessions,
        ...fresh.filter((s) => !doneKeys.has(`${s.dateIso}:${s.submateriId}`)),
      ];
    }

    if (pickedItem && todayBucket) {
      const openIdx = nextSessions.findIndex(
        (s) => s.dateIso === todayBucket.dateIso && !s.completed
      );
      if (openIdx >= 0) {
        nextSessions = nextSessions.map((s, i) =>
          i === openIdx
            ? {
                ...s,
                submateriId: pickedItem.id,
                title: pickedItem.title,
                playlistId: pickedItem.playlistId,
                playlistName: pickedItem.playlistName,
              }
            : s
        );
      }
    }

    const sanitized =
      sanitizeUpdatedDays(parsed.updatedDays, completedSessions) ?? nextSessions;

    const summary =
      String(parsed.summary ?? "").trim() ||
      "Capy udah atur ulang jadwal 7 hari kamu sesuai request!";
    const changes = Array.isArray(parsed.changes)
      ? parsed.changes.map((c) => String(c).trim()).filter(Boolean).slice(0, 6)
      : ["Jadwal 7 hari diperbarui oleh Capy AI."];

    return NextResponse.json({
      ok: true,
      source: "gemini",
      summary,
      changes,
      nextConfig,
      updatedDays: groupSessionsIntoSevenDays(sanitized),
      nextSessions: sanitized,
    });
  } catch {
    return fallbackResponse();
  }
}
