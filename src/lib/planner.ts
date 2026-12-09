import { ALL_SUBMATERI, type PlaylistId } from "./curriculum-153.ts";
import type { UnderstandingLevel } from "./types.ts";

export type DayName =
  | "Senin"
  | "Selasa"
  | "Rabu"
  | "Kamis"
  | "Jumat"
  | "Sabtu"
  | "Minggu";

export const DAYS_OF_WEEK: DayName[] = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

export interface PlannerConfig {
  weekdayHours: number;
  weekendHours: number;
  sessionDurationMins: 25 | 40 | 50 | 60;
  startTime: string; // HH:MM
  restDay: DayName | "None";
  focusPlaylist: PlaylistId | "ALL";
}

export interface PlannedSession {
  id: string;
  dayIndex: number; // 0..6 relative to today
  dayLabel: DayName;
  dateIso: string;
  startTime: string;
  durationMins: number;
  submateriId: string;
  title: string;
  playlistId: PlaylistId;
  playlistName: string;
  completed: boolean;
}

export const DEFAULT_PLANNER_CONFIG: PlannerConfig = {
  weekdayHours: 2,
  weekendHours: 3,
  sessionDurationMins: 40,
  startTime: "19:00",
  restDay: "Minggu",
  focusPlaylist: "ALL",
};

function addMinutesToTime(hhmm: string, minsToAdd: number): string {
  const [hStr, mStr] = hhmm.split(":");
  const baseMins = (Number(hStr) || 19) * 60 + (Number(mStr) || 0);
  const total = (baseMins + minsToAdd) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function getIndonesianDayName(date: Date): DayName {
  // JS getDay(): 0=Sun, 1=Mon, ..., 6=Sat
  const map: DayName[] = [
    "Minggu",
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
  ];
  return map[date.getDay()];
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Generates an automatic 7-day study schedule prioritizing unmastered
 * ("bingung" -> "belum" -> "cukup") submateri from the 153-topic curriculum.
 */
export function generateSevenDayPlan(
  config: PlannerConfig,
  statusBySubmateriId: Record<string, UnderstandingLevel>,
  baseDate: Date = new Date()
): PlannedSession[] {
  const pool = ALL_SUBMATERI.filter((item) =>
    config.focusPlaylist === "ALL"
      ? true
      : item.playlistId === config.focusPlaylist
  );

  const priorityRank: Record<UnderstandingLevel, number> = {
    bingung: 0,
    belum: 1,
    cukup: 2,
    paham: 3,
  };

  const sortedPool = [...pool].sort((a, b) => {
    const ra = priorityRank[statusBySubmateriId[a.id] ?? "belum"];
    const rb = priorityRank[statusBySubmateriId[b.id] ?? "belum"];
    return ra - rb;
  });

  const sessions: PlannedSession[] = [];
  let cursor = 0;

  for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
    const d = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate() + dayOffset
    );
    const dayLabel = getIndonesianDayName(d);
    const dateIso = toIsoDate(d);

    if (config.restDay !== "None" && dayLabel === config.restDay) {
      continue;
    }

    const isWeekend = dayLabel === "Sabtu" || dayLabel === "Minggu";
    const dailyMins = Math.round(
      (isWeekend ? config.weekendHours : config.weekdayHours) * 60
    );
    const count = Math.max(
      1,
      Math.min(6, Math.floor(dailyMins / config.sessionDurationMins))
    );

    let offsetMins = 0;
    for (let s = 0; s < count; s++) {
      const topic = sortedPool[cursor % sortedPool.length];
      cursor += 1;
      sessions.push({
        id: `${dateIso}-${s}-${topic.id}`,
        dayIndex: dayOffset,
        dayLabel,
        dateIso,
        startTime: addMinutesToTime(config.startTime, offsetMins),
        durationMins: config.sessionDurationMins,
        submateriId: topic.id,
        title: topic.title,
        playlistId: topic.playlistId,
        playlistName: topic.playlistName,
        completed: false,
      });
      offsetMins += config.sessionDurationMins + 10; // 10m break
    }
  }

  return sessions;
}

export interface FeedbackPreview {
  summary: string;
  changes: string[];
  nextConfig: PlannerConfig;
  nextSessions: PlannedSession[];
  source?: "gemini" | "fallback";
}

export interface DayScheduleBucket {
  dayIndex: number;
  dayLabel: DayName;
  dateIso: string;
  sessions: PlannedSession[];
}

export function groupSessionsIntoSevenDays(
  sessions: PlannedSession[],
  baseDate: Date = new Date()
): DayScheduleBucket[] {
  const buckets: DayScheduleBucket[] = [];
  const byDate = new Map<string, DayScheduleBucket>();

  for (let i = 0; i < 7; i++) {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    const dateIso = toIsoDate(d);
    const bucket: DayScheduleBucket = {
      dayIndex: i,
      dayLabel: getIndonesianDayName(d),
      dateIso,
      sessions: [],
    };
    buckets.push(bucket);
    byDate.set(dateIso, bucket);
  }

  for (const s of sessions) {
    const existing = byDate.get(s.dateIso);
    if (existing) {
      existing.sessions.push(s);
    } else {
      const extra: DayScheduleBucket = {
        dayIndex: s.dayIndex,
        dayLabel: s.dayLabel,
        dateIso: s.dateIso,
        sessions: [s],
      };
      buckets.push(extra);
      byDate.set(s.dateIso, extra);
    }
  }

  return buckets.sort((a, b) => a.dateIso.localeCompare(b.dateIso));
}

export function findWeakestPlaylist(
  statusBySubmateriId: Record<string, UnderstandingLevel>
): PlaylistId {
  const playlistIds: PlaylistId[] = [
    "matematika-dasar",
    "logika-dasar",
    "bahasa-inggris",
    "bhs-indonesia-dasar",
  ];
  let weakest: PlaylistId = "matematika-dasar";
  let lowestScore = Number.POSITIVE_INFINITY;

  for (const pid of playlistIds) {
    const items = ALL_SUBMATERI.filter((s) => s.playlistId === pid);
    if (items.length === 0) continue;
    let points = 0;
    for (const item of items) {
      const st = statusBySubmateriId[item.id] ?? "belum";
      if (st === "paham") points += 3;
      else if (st === "cukup") points += 2;
      else if (st === "bingung") points += 0.5;
    }
    const ratio = points / (items.length * 3);
    if (ratio < lowestScore) {
      lowestScore = ratio;
      weakest = pid;
    }
  }
  return weakest;
}

export function pickReplacementSubmateri(
  currentSubmateriId: string,
  playlistId: PlaylistId,
  statusBySubmateriId: Record<string, UnderstandingLevel>,
  usedSubmateriIds: Set<string>
) {
  const samePlaylist = ALL_SUBMATERI.filter(
    (s) => s.playlistId === playlistId && s.id !== currentSubmateriId
  );
  const notUsed = samePlaylist.filter((s) => !usedSubmateriIds.has(s.id));
  const pool = notUsed.length > 0 ? notUsed : samePlaylist;
  const rank = (id: string) => {
    const st = statusBySubmateriId[id] ?? "belum";
    if (st === "bingung") return 0;
    if (st === "belum") return 1;
    if (st === "cukup") return 2;
    return 3;
  };
  return [...pool].sort((a, b) => rank(a.id) - rank(b.id))[0] ?? null;
}

function parseCasualTime(lower: string): string | null {
  const exactMatch = lower.match(/(?:jam|pukul|mulai|start)?\s*(\d{1,2})[:.](\d{2})/);
  if (exactMatch) {
    let h = Math.min(23, Math.max(0, Number(exactMatch[1])));
    const m = Math.min(59, Math.max(0, Number(exactMatch[2])));
    if (
      (lower.includes("malem") || lower.includes("malam") || lower.includes("pm")) &&
      h >= 1 &&
      h <= 11
    ) {
      h += 12;
    }
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  const singleHour = lower.match(/jam\s+(\d{1,2})\b/);
  if (singleHour) {
    let h = Math.min(23, Math.max(0, Number(singleHour[1])));
    if (
      (lower.includes("malem") || lower.includes("malam") || lower.includes("pm")) &&
      h >= 1 &&
      h <= 11
    ) {
      h += 12;
    } else if (lower.includes("sore") && h >= 1 && h <= 6) {
      h += 12;
    }
    return `${String(h).padStart(2, "0")}:00`;
  }

  if (lower.includes("pindah malem") || lower.includes("pindah malam") || lower.includes("belajar malem")) {
    return "20:00";
  }
  if (lower.includes("pindah pagi") || lower.includes("belajar pagi")) {
    return "07:30";
  }
  if (lower.includes("pindah sore") || lower.includes("belajar sore")) {
    return "16:00";
  }
  return null;
}

/**
 * Smart offline fallback parser that understands casual Indonesian/English requests
 * while preserving completed sessions.
 */
export function fallbackAdjustSchedule(
  feedbackText: string,
  currentConfig: PlannerConfig,
  currentSessions: PlannedSession[],
  statusBySubmateriId: Record<string, UnderstandingLevel>,
  baseDate: Date = new Date()
): FeedbackPreview {
  const lower = feedbackText.trim().toLowerCase();
  const nextConfig: PlannerConfig = { ...currentConfig };
  const changes: string[] = [];
  const completedSessions = currentSessions.filter((s) => s.completed);

  // Quick case A: "hari ini" light mode ("hari ini capek / mager / ringan")
  const wantsTodayLight =
    (lower.includes("hari ini") || lower.includes("today")) &&
    (lower.includes("capek") ||
      lower.includes("mager") ||
      lower.includes("ringan") ||
      lower.includes("dikit") ||
      lower.includes("kewalahan"));

  // Quick case B: "besok" light mode ("besok mager / dikitin")
  const wantsTomorrowLight =
    (lower.includes("besok") || lower.includes("tomorrow")) &&
    (lower.includes("capek") ||
      lower.includes("mager") ||
      lower.includes("ringan") ||
      lower.includes("dikit") ||
      lower.includes("libur") ||
      lower.includes("kosong"));

  if (wantsTodayLight || wantsTomorrowLight) {
    const targetOffset = wantsTomorrowLight ? 1 : 0;
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + targetOffset);
    const targetIso = toIsoDate(d);
    const label = targetOffset === 1 ? "besok" : "hari ini";
    const wantsFullRest = lower.includes("libur") || lower.includes("kosong");

    let keptOne = false;
    const nextSessions = currentSessions
      .map((s) => {
        if (s.dateIso !== targetIso || s.completed) return s;
        if (wantsFullRest) return null;
        if (!keptOne) {
          keptOne = true;
          return { ...s, durationMins: 25 };
        }
        return null;
      })
      .filter((s): s is PlannedSession => s !== null);

    const msg = wantsFullRest
      ? `Sesi ${label} dikosongkan biar kamu bisa istirahat penuh.`
      : `Jadwal ${label} diringankan jadi 1 sesi santai 25 menit.`;
    changes.push(msg);

    return {
      summary: `Santai aja, Capy udah aturin! ${msg}`,
      changes,
      nextConfig,
      nextSessions,
      source: "fallback",
    };
  }

  // Quick case C: "liburkan akhir pekan / weekend libur"
  if (
    (lower.includes("akhir pekan") || lower.includes("weekend")) &&
    (lower.includes("libur") || lower.includes("kosong") || lower.includes("off"))
  ) {
    nextConfig.restDay = "Minggu";
    const nextSessions = currentSessions.filter(
      (s) => s.completed || (s.dayLabel !== "Sabtu" && s.dayLabel !== "Minggu")
    );
    changes.push("Sabtu & Minggu dikosongkan untuk istirahat akhir pekan.");
    return {
      summary: "Akhir pekan kamu udah Capy liburkan! Fokus tenang di hari kerja ya.",
      changes,
      nextConfig,
      nextSessions,
      source: "fallback",
    };
  }

  // Quick case D: "mode santai / 1 sesi per hari"
  if (
    lower.includes("mode santai") ||
    lower.includes("1 sesi") ||
    lower.includes("satu sesi")
  ) {
    nextConfig.weekdayHours = 0.7;
    nextConfig.weekendHours = 0.7;
    nextConfig.sessionDurationMins = 40;
    changes.push("Mode santai aktif: maksimal 1 sesi (40 menit) per hari.");
  }

  // 1. Rest day detection ("rabu ada TO jd libur", "jumat kosongin", "rest sabtu")
  for (const day of DAYS_OF_WEEK) {
    const dl = day.toLowerCase();
    if (
      lower.includes(dl) &&
      (lower.includes("kosong") ||
        lower.includes("libur") ||
        lower.includes("istirahat") ||
        lower.includes("rest") ||
        lower.includes("off") ||
        lower.includes("to akbar") ||
        lower.includes("tryout") ||
        lower.includes("sibuk"))
    ) {
      nextConfig.restDay = day;
      changes.push(`Hari ${day} dijadikan hari kosong/istirahat.`);
      break;
    }
  }

  // 2. Casual or exact start time detection
  const parsedTime = parseCasualTime(lower);
  if (parsedTime) {
    nextConfig.startTime = parsedTime;
    changes.push(`Jam mulai belajar dipindah ke ${parsedTime}.`);
  }

  // 3. Session duration detection ("25 menit", "40m", "50 menit", "60 menit")
  const durMatch = lower.match(/(25|40|50|60)\s*(?:menit|mnt|m\b)/);
  if (durMatch) {
    nextConfig.sessionDurationMins = Number(durMatch[1]) as 25 | 40 | 50 | 60;
    changes.push(`Durasi tiap sesi diubah ke ${nextConfig.sessionDurationMins} menit.`);
  }

  // 4. Hours load adjustment
  const hourMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*jam/);
  if (hourMatch && !lower.includes("jam " + hourMatch[1])) {
    const hrs = Math.min(6, Math.max(0.5, Number(hourMatch[1].replace(",", "."))));
    nextConfig.weekdayHours = hrs;
    nextConfig.weekendHours = Math.min(6, Math.max(hrs, nextConfig.weekendHours));
    changes.push(`Target harian diatur ke ${hrs} jam/hari.`);
  } else if (
    !lower.includes("mode santai") &&
    !lower.includes("1 sesi") &&
    (lower.includes("kurangi") ||
      lower.includes("ringan") ||
      lower.includes("capek") ||
      lower.includes("mager") ||
      lower.includes("dikit") ||
      lower.includes("kewalahan") ||
      lower.includes("padat"))
  ) {
    nextConfig.weekdayHours = Math.max(1, Number((nextConfig.weekdayHours - 0.5).toFixed(1)));
    nextConfig.weekendHours = Math.max(1, Number((nextConfig.weekendHours - 0.5).toFixed(1)));
    changes.push(
      `Beban belajar dikurangi jadi ${nextConfig.weekdayHours}j weekday / ${nextConfig.weekendHours}j weekend.`
    );
  } else if (
    (lower.includes("tambah") && lower.includes("jam")) ||
    lower.includes("ngebut") ||
    lower.includes("gaspol")
  ) {
    nextConfig.weekdayHours = Math.min(5, Number((nextConfig.weekdayHours + 0.5).toFixed(1)));
    changes.push(`Tempo belajar dinaikkan jadi ${nextConfig.weekdayHours} jam/hari.`);
  }

  // 5. Playlist focus ("subtes lemah", "matematika", "logika", "inggris", "indonesia")
  if (lower.includes("lemah") || lower.includes("weak")) {
    const weakest = findWeakestPlaylist(statusBySubmateriId);
    nextConfig.focusPlaylist = weakest;
    changes.push(`Prioritas diarahkan ke playlist terlemah kamu (${weakest}).`);
  } else if (lower.includes("matematika") || lower.includes("mtk") || lower.includes("pk")) {
    nextConfig.focusPlaylist = "matematika-dasar";
    changes.push("Prioritas fokus: Matematika Dasar.");
  } else if (lower.includes("logika") || lower.includes("pu")) {
    nextConfig.focusPlaylist = "logika-dasar";
    changes.push("Prioritas fokus: Logika Dasar.");
  } else if (lower.includes("inggris") || lower.includes("english") || lower.includes("lbe")) {
    nextConfig.focusPlaylist = "bahasa-inggris";
    changes.push("Prioritas fokus: Bahasa Inggris.");
  } else if (lower.includes("indonesia") || lower.includes("puebi") || lower.includes("pbm")) {
    nextConfig.focusPlaylist = "bhs-indonesia-dasar";
    changes.push("Prioritas fokus: Bhs Indonesia Dasar.");
  } else if (lower.includes("semua") || lower.includes("campur") || lower.includes("seimbang")) {
    nextConfig.focusPlaylist = "ALL";
    changes.push("Prioritas fokus: Semua 4 Playlist Seimbang.");
  }

  const regenerated = generateSevenDayPlan(
    nextConfig,
    statusBySubmateriId,
    baseDate
  );

  // Preserve already completed sessions so user progress is never lost
  const merged = [...completedSessions];
  const existingKeys = new Set(
    completedSessions.map((s) => `${s.dateIso}:${s.submateriId}`)
  );
  for (const s of regenerated) {
    if (!existingKeys.has(`${s.dateIso}:${s.submateriId}`)) {
      merged.push(s);
    }
  }

  return {
    summary:
      changes.length > 0
        ? `Oke beres! Capy udah sesuaikan jadwal 7 hari kamu sesuai request.`
        : "Jadwal 7 hari disusun ulang dari submateri yang paling perlu dipelajari.",
    changes:
      changes.length > 0
        ? changes
        : ["Jadwal disegarkan berdasarkan prioritas submateri yang belum dikuasai."],
    nextConfig,
    nextSessions: merged,
    source: "fallback",
  };
}

/**
 * Deterministic natural-language Indonesian/English schedule feedback parser.
 * Produces a preview diff (config + sessions) before the user clicks Apply or Discard.
 */
export function previewNaturalLanguageFeedback(
  feedbackText: string,
  currentConfig: PlannerConfig,
  statusBySubmateriId: Record<string, UnderstandingLevel>,
  baseDate: Date = new Date()
): FeedbackPreview {
  return fallbackAdjustSchedule(
    feedbackText,
    currentConfig,
    [],
    statusBySubmateriId,
    baseDate
  );
}
