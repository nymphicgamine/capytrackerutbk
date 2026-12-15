import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ALL_SUBMATERI, type PlaylistId } from "@/lib/curriculum-153";
import {
  DAYS_OF_WEEK,
  DEFAULT_PLANNER_CONFIG,
  fallbackAdjustSchedule,
  groupSessionsIntoSevenDays,
  type DayName,
  type PlannedSession,
  type PlannerConfig,
} from "@/lib/planner";
import type { UnderstandingLevel } from "@/lib/types";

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

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase is not configured." },
      { status: 500 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: {
    feedbackText?: string;
    config?: PlannerConfig;
    sessions?: PlannedSession[];
    statusBySubmateriId?: Record<string, UnderstandingLevel>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const feedbackText = String(body.feedbackText ?? "").trim().slice(0, 500);
  if (!feedbackText) {
    return NextResponse.json(
      { ok: false, error: "Tulis dulu perubahan jadwal yang kamu mau." },
      { status: 400 }
    );
  }

  const currentConfig = body.config ?? DEFAULT_PLANNER_CONFIG;
  const currentSessions = Array.isArray(body.sessions) ? body.sessions : [];
  const statusMap = body.statusBySubmateriId ?? {};
  const completedSessions = currentSessions.filter((s) => s.completed);

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey || apiKey === "your-gemini-api-key") {
    const fb = fallbackAdjustSchedule(
      feedbackText,
      currentConfig,
      currentSessions,
      statusMap
    );
    return NextResponse.json({
      ok: true,
      source: "fallback",
      summary: fb.summary,
      changes: fb.changes,
      nextConfig: fb.nextConfig,
      updatedDays: groupSessionsIntoSevenDays(fb.nextSessions),
      nextSessions: fb.nextSessions,
    });
  }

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
    .slice(0, 48)
    .map((s) => ({
      id: s.id,
      title: s.title,
      playlistId: s.playlistId,
      playlistName: s.playlistName,
      status: statusMap[s.id] ?? "belum",
    }));

  const currentDays = groupSessionsIntoSevenDays(currentSessions);

  const prompt = [
    "You are Capy, a warm, casual, encouraging UTBK/SNBT study buddy inside CAPYTRACKER.",
    "Understand ANY casual, slangy, typo-filled Indonesian/English request without rigid syntax, such as:",
    "- 'ah anjir aku udah belajar peluang kemarin bisa ga skrg belajar ini...' (skip/replace already-covered topic and pull the requested or next topic into today)",
    "- 'lagi capek banget hari ini kosongin aja dong' (clear today into rest/recharge and shift topics forward)",
    "- 'besok ada acara keluarga geser ke lusa ya' (shift tomorrow's sessions to day after tomorrow)",
    "- 'hari ini pengen fokus LBE sama bacaan aja' (swap today's topics to LBE/LBI reading)",
    "Rules:",
    "1. NEVER delete or uncheck any session where completed=true.",
    "2. Keep all 7 days in updatedDays with their original dateIso and dayLabel. A rest day simply has sessions: [].",
    "3. When adding or swapping topics, ONLY use submateriId, title, playlistId, and playlistName from CANDIDATE_SUBMATERI (or existing sessions).",
    "4. Keep startTime in HH:MM (24-hour format) and durationMins between 15 and 60.",
    "5. Return STRICT JSON matching this exact object shape (in warm casual Bahasa Indonesia for summary, no Unicode emoji):",
    '{ "summary": "1-2 casual encouraging Indonesian sentences from Capy confirming exact change", "changes": ["bullet 1", "bullet 2"], "nextConfig": { "weekdayHours": number, "weekendHours": number, "sessionDurationMins": 25|40|50|60, "startTime": "HH:MM", "restDay": "Senin"|"Selasa"|"Rabu"|"Kamis"|"Jumat"|"Sabtu"|"Minggu"|"None", "focusPlaylist": "ALL"|"matematika-dasar"|"logika-dasar"|"bahasa-inggris"|"bhs-indonesia-dasar" }, "updatedDays": [ { "dayIndex": number, "dayLabel": string, "dateIso": "YYYY-MM-DD", "sessions": [ { "id": string, "dayIndex": number, "dayLabel": string, "dateIso": "YYYY-MM-DD", "startTime": "HH:MM", "durationMins": number, "submateriId": string, "title": string, "playlistId": string, "playlistName": string, "completed": boolean } ] } ] }',
    "",
    `USER REQUEST: ${JSON.stringify(feedbackText)}`,
    `CURRENT_CONFIG: ${JSON.stringify(currentConfig)}`,
    `CURRENT_7_DAY_PLAN: ${JSON.stringify(currentDays)}`,
    `CANDIDATE_SUBMATERI: ${JSON.stringify(candidates)}`,
  ].join("\n");

  const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-2.5-flash"] as const;

  try {
    let geminiRes: Response | null = null;
    for (const modelId of GEMINI_MODELS) {
      const candidateRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.35,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      geminiRes = candidateRes;
      if (candidateRes.ok) break;
      if (candidateRes.status !== 404 && candidateRes.status !== 400) break;
    }

    if (!geminiRes || !geminiRes.ok) {
      const fb = fallbackAdjustSchedule(
        feedbackText,
        currentConfig,
        currentSessions,
        statusMap
      );
      return NextResponse.json({
        ok: true,
        source: "fallback",
        summary: fb.summary,
        changes: fb.changes,
        nextConfig: fb.nextConfig,
        updatedDays: groupSessionsIntoSevenDays(fb.nextSessions),
        nextSessions: fb.nextSessions,
      });
    }

    const geminiJson = await geminiRes.json();
    const rawOut =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const parsed = JSON.parse(rawOut) as Record<string, unknown>;

    const nextConfig = sanitizeConfig(parsed.nextConfig, currentConfig);
    const sanitizedSessions = sanitizeUpdatedDays(
      parsed.updatedDays,
      completedSessions
    );

    if (!sanitizedSessions) {
      const fb = fallbackAdjustSchedule(
        feedbackText,
        currentConfig,
        currentSessions,
        statusMap
      );
      return NextResponse.json({
        ok: true,
        source: "fallback",
        summary: fb.summary,
        changes: fb.changes,
        nextConfig: fb.nextConfig,
        updatedDays: groupSessionsIntoSevenDays(fb.nextSessions),
        nextSessions: fb.nextSessions,
      });
    }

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
      updatedDays: groupSessionsIntoSevenDays(sanitizedSessions),
      nextSessions: sanitizedSessions,
    });
  } catch {
    const fb = fallbackAdjustSchedule(
      feedbackText,
      currentConfig,
      currentSessions,
      statusMap
    );
    return NextResponse.json({
      ok: true,
      source: "fallback",
      summary: fb.summary,
      changes: fb.changes,
      nextConfig: fb.nextConfig,
      updatedDays: groupSessionsIntoSevenDays(fb.nextSessions),
      nextSessions: fb.nextSessions,
    });
  }
}
