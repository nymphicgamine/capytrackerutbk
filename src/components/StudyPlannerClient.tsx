"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CalendarDays,
  CheckSquare,
  Clock,
  Coffee,
  FastForward,
  Feather,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Zap,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GUEST_READONLY_MESSAGE, isGuestUserId } from "@/lib/guest";
import { CURRICULUM_PLAYLISTS, type PlaylistId } from "@/lib/curriculum-153";
import {
  UTBK_2026_SUBMATERI,
  UTBK_SECTIONS,
  type SectionCode,
  type SubmateriItem,
} from "@/data/utbk2026Data";
import {
  DAYS_OF_WEEK,
  DEFAULT_PLANNER_CONFIG,
  fallbackAdjustSchedule,
  generateSevenDayPlan,
  groupSessionsIntoSevenDays,
  makeDayLight15m,
  pullExtraTopicToDay,
  shiftDayToRecharge,
  skipSessionAndPullNext,
  tryInstantScheduleIntent,
  type DayName,
  type PlannedSession,
  type PlannerConfig,
} from "@/lib/planner";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelModal,
  PixelProgressBar,
  useToast,
} from "./ui/PixelUI";

function getMondayOfCurrentWeek(ref: Date = new Date()): Date {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const jsDay = d.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMon = jsDay === 0 ? -6 : 1 - jsDay;
  d.setDate(d.getDate() + diffToMon);
  return d;
}

function toLocalIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function sectionToPlaylistId(section: SectionCode): PlaylistId {
  if (section === "C" || section === "D") return "logika-dasar";
  if (section === "E") return "bhs-indonesia-dasar";
  if (section === "F") return "bahasa-inggris";
  return "matematika-dasar";
}

export function StudyPlannerClient({
  userId,
}: {
  userId: string;
  profileTargetDate?: string | null;
}) {
  const { pushToast } = useToast();
  const isGuest = isGuestUserId(userId);
  const storageKey = `capytracker_weekly_plan_v1:${userId || "guest"}`;
  const mondayBase = useMemo(() => getMondayOfCurrentWeek(), []);
  const todayIso = useMemo(() => toLocalIso(new Date()), []);

  const [config, setConfig] = useState<PlannerConfig>(DEFAULT_PLANNER_CONFIG);
  const [sessions, setSessions] = useState<PlannedSession[]>(() =>
    generateSevenDayPlan(DEFAULT_PLANNER_CONFIG, {}, getMondayOfCurrentWeek())
  );
  const [rechargeDates, setRechargeDates] = useState<string[]>([]);
  const [feedbackText, setFeedbackText] = useState("");
  const [adjusting, setAdjusting] = useState(false);
  const [assistantReply, setAssistantReply] = useState<{
    summary: string;
    changes?: string[];
  } | null>(null);

  // "Ganti Materi" modal state
  const [swapTargetDate, setSwapTargetDate] = useState<string | null>(null);
  const [swapSlotId, setSwapSlotId] = useState<string>("__NEW__");
  const [swapSection, setSwapSection] = useState<SectionCode>("A");
  const [swapSearch, setSwapSearch] = useState("");

  // Hydrate from localStorage then Supabase study_plans
  useEffect(() => {
    if (isGuest) return;
    let loadedLocal = false;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          config?: PlannerConfig;
          sessions?: PlannedSession[];
          rechargeDates?: string[];
        };
        if (parsed.config) setConfig(parsed.config);
        if (Array.isArray(parsed.sessions) && parsed.sessions.length > 0) {
          setSessions(parsed.sessions);
          loadedLocal = true;
        }
        if (Array.isArray(parsed.rechargeDates)) {
          setRechargeDates(parsed.rechargeDates);
        }
      }
    } catch {
      // Ignore malformed localStorage
    }

    if (!userId || userId === "guest") return;
    let cancelled = false;

    (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data } = await supabase
          .from("study_plans")
          .select("config, sessions")
          .eq("user_id", userId)
          .maybeSingle<{
            config: Record<string, unknown>;
            sessions: PlannedSession[];
          }>();

        if (!cancelled && !loadedLocal && data) {
          const remoteCfg = data.config?.weeklyConfig as
            | PlannerConfig
            | undefined;
          const remoteRecharge = data.config?.rechargeDates as
            | string[]
            | undefined;
          if (remoteCfg) setConfig(remoteCfg);
          if (Array.isArray(remoteRecharge)) setRechargeDates(remoteRecharge);
          if (Array.isArray(data.sessions) && data.sessions.length > 0) {
            setSessions(data.sessions);
          }
        }
      } catch {
        // Offline fallback works via localStorage
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isGuest, storageKey, userId]);

  function guardGuest(): boolean {
    if (!isGuest) return false;
    pushToast(GUEST_READONLY_MESSAGE, "info");
    return true;
  }

  async function persistWeeklyPlan(
    nextConfig: PlannerConfig,
    nextSessions: PlannedSession[],
    nextRechargeDates: string[] = rechargeDates
  ) {
    if (isGuest) return;
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({
          config: nextConfig,
          sessions: nextSessions,
          rechargeDates: nextRechargeDates,
        })
      );
    } catch {
      // Ignore quota errors
    }

    if (!userId || userId === "guest") return;
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: existing } = await supabase
        .from("study_plans")
        .select("config")
        .eq("user_id", userId)
        .maybeSingle<{ config: Record<string, unknown> }>();

      const mergedConfig = {
        ...(existing?.config ?? {}),
        weeklyConfig: nextConfig,
        rechargeDates: nextRechargeDates,
      };

      await supabase.from("study_plans").upsert(
        {
          user_id: userId,
          config: mergedConfig,
          sessions: nextSessions,
        },
        { onConflict: "user_id" }
      );
    } catch {
      // Graceful localStorage fallback
    }
  }

  function handleGenerateSchedule() {
    if (guardGuest()) return;
    const completed = sessions.filter((s) => s.completed);
    const fresh = generateSevenDayPlan(config, {}, mondayBase);
    const existingKeys = new Set(
      completed.map((s) => `${s.dateIso}:${s.submateriId}`)
    );
    const merged = [
      ...completed,
      ...fresh.filter((s) => !existingKeys.has(`${s.dateIso}:${s.submateriId}`)),
    ];
    setSessions(merged);
    setRechargeDates([]);
    void persistWeeklyPlan(config, merged, []);
    pushToast("Jadwal belajar Senin-Minggu berhasil disusun!", "success");
  }

  function handleToggleSession(sessionId: string) {
    if (guardGuest()) return;
    const next = sessions.map((s) =>
      s.id === sessionId ? { ...s, completed: !s.completed } : s
    );
    setSessions(next);
    void persistWeeklyPlan(config, next, rechargeDates);
  }

  const dayBuckets = useMemo(
    () => groupSessionsIntoSevenDays(sessions, mondayBase).slice(0, 7),
    [sessions, mondayBase]
  );

  async function activateStreakShieldIfToday(dateIso: string) {
    if (dateIso !== todayIso || !userId || userId === "guest") return;
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase
        .from("user_progression")
        .update({ last_study_date: todayIso })
        .eq("user_id", userId);
    } catch {
      // Offline fallback via localStorage rechargeDates
    }
  }

  function handleMarkRechargeDay(dateIso: string, dayLabel: DayName) {
    if (guardGuest()) return;
    const res = shiftDayToRecharge(
      sessions,
      dateIso,
      dayBuckets,
      config,
      rechargeDates
    );
    setSessions(res.nextSessions);
    setRechargeDates(res.nextRechargeDates);
    void persistWeeklyPlan(config, res.nextSessions, res.nextRechargeDates);
    void activateStreakShieldIfToday(dateIso);

    if (res.shiftedCount > 0) {
      pushToast(
        `${dayLabel} jadi Hari Istirahat Capy (Perisai Streak aktif!). ${res.shiftedCount} materi digeser ke hari berikutnya.`,
        "info"
      );
    } else {
      pushToast(
        `${dayLabel} ditandai Hari Istirahat Capy. Perisai Istirahat menjaga streak kamu tetap aman!`,
        "info"
      );
    }
  }

  function handleSkipAndPullNext(dateIso: string, dayLabel: DayName) {
    if (guardGuest()) return;
    const nextRecharge = rechargeDates.filter((d) => d !== dateIso);
    const res = skipSessionAndPullNext(sessions, dateIso, dayBuckets, config, {});
    setSessions(res.nextSessions);
    setRechargeDates(nextRecharge);
    void persistWeeklyPlan(config, res.nextSessions, nextRecharge);
    pushToast(
      res.skippedTitle
        ? `${dayLabel}: "${res.skippedTitle}" dilewati, diganti "${res.pulledTitle}".`
        : `${dayLabel}: Materi baru "${res.pulledTitle}" dimasukkan.`,
      "success"
    );
  }

  function handleLightMode15m(dateIso: string, dayLabel: DayName) {
    if (guardGuest()) return;
    const res = makeDayLight15m(sessions, dateIso, dayBuckets, config);
    setSessions(res.nextSessions);
    void persistWeeklyPlan(config, res.nextSessions, rechargeDates);
    pushToast(
      `${dayLabel} diubah ke Mode Ringan 15m.${res.shiftedCount > 0 ? ` ${res.shiftedCount} sesi lain digeser.` : ""}`,
      "info"
    );
  }

  function handleBoostPlusOne(dateIso: string, dayLabel: DayName) {
    if (guardGuest()) return;
    const nextRecharge = rechargeDates.filter((d) => d !== dateIso);
    const res = pullExtraTopicToDay(sessions, dateIso, dayBuckets, config, {});
    setSessions(res.nextSessions);
    setRechargeDates(nextRecharge);
    void persistWeeklyPlan(config, res.nextSessions, nextRecharge);
    pushToast(
      `${dayLabel} ditambah 1 materi prioritas: "${res.pulledTitle}"!`,
      "success"
    );
  }

  function handleReactivateDay(dateIso: string, dayLabel: DayName) {
    if (guardGuest()) return;
    const nextRecharge = rechargeDates.filter((d) => d !== dateIso);
    setRechargeDates(nextRecharge);
    void persistWeeklyPlan(config, sessions, nextRecharge);
    pushToast(
      `${dayLabel} diaktifkan kembali. Klik "Ganti Materi" untuk mengisi topik.`,
      "success"
    );
  }

  function openSwapModal(dateIso: string) {
    if (guardGuest()) return;
    const daySessions = sessions.filter((s) => s.dateIso === dateIso);
    const firstOpen = daySessions.find((s) => !s.completed) ?? daySessions[0];
    setSwapTargetDate(dateIso);
    setSwapSlotId(firstOpen ? firstOpen.id : "__NEW__");
    setSwapSearch("");
  }

  function handlePickSubmateri(item: SubmateriItem) {
    if (!swapTargetDate) return;
    const bucket = dayBuckets.find((b) => b.dateIso === swapTargetDate);
    if (!bucket) return;

    const nextRecharge = rechargeDates.filter((d) => d !== swapTargetDate);
    const playlistId = sectionToPlaylistId(item.section);
    const playlistLabel = `Bagian ${item.section}`;

    let nextSessions: PlannedSession[];
    if (swapSlotId === "__NEW__") {
      const existingCount = bucket.sessions.length;
      const [hStr, mStr] = config.startTime.split(":");
      const totalMins =
        (Number(hStr) || 19) * 60 +
        (Number(mStr) || 0) +
        existingCount * (config.sessionDurationMins + 10);
      const hh = String(Math.floor((totalMins % 1440) / 60)).padStart(2, "0");
      const mm = String(totalMins % 60).padStart(2, "0");

      const newSession: PlannedSession = {
        id: `${bucket.dateIso}-manual-${Date.now()}-${item.id}`,
        dayIndex: bucket.dayIndex,
        dayLabel: bucket.dayLabel,
        dateIso: bucket.dateIso,
        startTime: `${hh}:${mm}`,
        durationMins: config.sessionDurationMins,
        submateriId: item.id,
        title: item.title,
        playlistId,
        playlistName: playlistLabel,
        completed: false,
      };
      nextSessions = [...sessions, newSession];
    } else {
      nextSessions = sessions.map((s) =>
        s.id === swapSlotId
          ? {
              ...s,
              submateriId: item.id,
              title: item.title,
              playlistId,
              playlistName: playlistLabel,
              completed: false,
            }
          : s
      );
    }

    setSessions(nextSessions);
    setRechargeDates(nextRecharge);
    void persistWeeklyPlan(config, nextSessions, nextRecharge);
    setSwapTargetDate(null);
    pushToast(
      `Materi ${bucket.dayLabel} diperbarui: ${item.title} (${playlistLabel}).`,
      "success"
    );
  }

  async function handleQuickAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (guardGuest()) return;
    const text = feedbackText.trim();
    if (!text) return;

    const applyScheduleUpdate = (
      nextCfg: PlannerConfig,
      nextSess: PlannedSession[],
      summary: string,
      changes?: string[]
    ) => {
      const lower = text.toLowerCase();
      const isRestCmd =
        lower.includes("kosong") ||
        lower.includes("capek") ||
        lower.includes("libur") ||
        lower.includes("istirahat");
      const nextRecharge =
        isRestCmd && lower.includes("hari ini") && !rechargeDates.includes(todayIso)
          ? [...rechargeDates, todayIso]
          : rechargeDates;
      setConfig(nextCfg);
      setSessions(nextSess);
      setRechargeDates(nextRecharge);
      void persistWeeklyPlan(nextCfg, nextSess, nextRecharge);
      if (isRestCmd && lower.includes("hari ini")) {
        void activateStreakShieldIfToday(todayIso);
      }
      setAssistantReply({ summary, changes });
      setFeedbackText("");
      pushToast(summary, "success");
    };

    const instant = tryInstantScheduleIntent(text, config, sessions, {}, new Date());
    if (instant) {
      applyScheduleUpdate(
        instant.nextConfig,
        instant.nextSessions,
        instant.summary,
        instant.changes
      );
      return;
    }

    setAdjusting(true);
    try {
      const res = await fetch("/api/adjust-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedbackText: text,
          config,
          sessions,
          statusBySubmateriId: {},
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          ok?: boolean;
          summary?: string;
          changes?: string[];
          nextConfig?: PlannerConfig;
          nextSessions?: PlannedSession[];
        };
        if (json.ok && json.nextConfig && Array.isArray(json.nextSessions)) {
          applyScheduleUpdate(
            json.nextConfig,
            json.nextSessions,
            json.summary ?? "Jadwal berhasil disesuaikan!",
            Array.isArray(json.changes) ? json.changes : undefined
          );
          return;
        }
      }

      const fb = fallbackAdjustSchedule(text, config, sessions, {}, new Date());
      applyScheduleUpdate(fb.nextConfig, fb.nextSessions, fb.summary, fb.changes);
    } catch {
      const fb = fallbackAdjustSchedule(text, config, sessions, {}, new Date());
      applyScheduleUpdate(fb.nextConfig, fb.nextSessions, fb.summary, fb.changes);
    } finally {
      setAdjusting(false);
    }
  }

  const totalSessions = sessions.length;
  const completedCount = sessions.filter((s) => s.completed).length;

  const swapBucket = useMemo(
    () => dayBuckets.find((b) => b.dateIso === swapTargetDate) ?? null,
    [dayBuckets, swapTargetDate]
  );

  const filteredSwapItems = useMemo(() => {
    const q = swapSearch.trim().toLowerCase();
    return UTBK_2026_SUBMATERI.filter((item) => {
      if (item.section !== swapSection) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.topicGroup.toLowerCase().includes(q)
      );
    });
  }, [swapSection, swapSearch]);

  return (
    <div className="min-w-0 space-y-3.5">
      <PixelCard
        title="JADWAL BELAJAR MINGGUAN (SENIN-MINGGU)"
        subtitle="Jadwal 7 hari fleksibel — bisa istirahat kapan saja."
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            {rechargeDates.length > 0 && (
              <PixelBadge tone="amber">
                <ShieldCheck className="h-3 w-3 shrink-0" />
                <span>PERISAI ISTIRAHAT AKTIF</span>
              </PixelBadge>
            )}
            <PixelBadge tone="moss">
              {completedCount} / {totalSessions} SESI SELESAI
            </PixelBadge>
          </div>
        }
      >
        {/* Weekly Schedule Configuration */}
        <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-3 space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="planner-weekday-hours"
                className="mb-1 block text-xs font-bold"
              >
                Target Hari Kerja (Jam/Hari)
              </label>
              <input
                id="planner-weekday-hours"
                type="number"
                min={0.5}
                max={8}
                step={0.5}
                value={config.weekdayHours}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    weekdayHours: Math.max(0.5, Math.min(8, Number(e.target.value) || 1)),
                  }))
                }
                className="pixel-input w-full px-2.5 py-1 text-xs font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="planner-weekend-hours"
                className="mb-1 block text-xs font-bold"
              >
                Target Akhir Pekan (Jam/Hari)
              </label>
              <input
                id="planner-weekend-hours"
                type="number"
                min={0.5}
                max={10}
                step={0.5}
                value={config.weekendHours}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    weekendHours: Math.max(0.5, Math.min(10, Number(e.target.value) || 1)),
                  }))
                }
                className="pixel-input w-full px-2.5 py-1 text-xs font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="planner-duration"
                className="mb-1 block text-xs font-bold"
              >
                Durasi Tiap Sesi
              </label>
              <select
                id="planner-duration"
                value={config.sessionDurationMins}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sessionDurationMins: Number(e.target.value) as 25 | 40 | 50 | 60,
                  }))
                }
                className="pixel-input w-full px-2.5 py-1 text-xs font-bold cursor-pointer"
              >
                <option value={25}>25 Menit (Ringan)</option>
                <option value={40}>40 Menit (Standar)</option>
                <option value={50}>50 Menit (Fokus)</option>
                <option value={60}>60 Menit (Intensif)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="planner-start-time"
                className="mb-1 block text-xs font-bold"
              >
                Jam Mulai Belajar
              </label>
              <input
                id="planner-start-time"
                type="time"
                value={config.startTime}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    startTime: e.target.value || "19:00",
                  }))
                }
                className="pixel-input w-full px-2.5 py-1 text-xs font-bold"
              />
            </div>

            <div>
              <label
                htmlFor="planner-rest-day"
                className="mb-1 block text-xs font-bold"
              >
                Hari Istirahat Rutin
              </label>
              <select
                id="planner-rest-day"
                value={config.restDay}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    restDay: e.target.value as DayName | "None",
                  }))
                }
                className="pixel-input w-full px-2.5 py-1 text-xs font-bold cursor-pointer"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="None">Tanpa Hari Libur</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="planner-focus-playlist"
                className="mb-1 block text-xs font-bold"
              >
                Fokus Materi
              </label>
              <select
                id="planner-focus-playlist"
                value={config.focusPlaylist}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    focusPlaylist: e.target.value as PlaylistId | "ALL",
                  }))
                }
                className="pixel-input w-full px-2.5 py-1 text-xs font-bold cursor-pointer"
              >
                <option value="ALL">Semua Subtes Seimbang</option>
                {CURRICULUM_PLAYLISTS.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#5C4033]/35 pt-2.5">
            <div className="w-full sm:w-64">
              <PixelProgressBar
                value={completedCount}
                max={Math.max(1, totalSessions)}
                label="Progres Minggu Ini"
                tone="moss"
              />
            </div>

            <PixelButton
              type="button"
              variant="primary"
              size="sm"
              onClick={handleGenerateSchedule}
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              <span>Susun Jadwal Minggu Ini</span>
            </PixelButton>
          </div>
        </div>

        {/* Natural-Language AI Schedule Assistant */}
        <form
          onSubmit={handleQuickAdjust}
          className="mt-3 rpg-subcard flex flex-wrap items-center gap-2 border border-[#5C4033]/50 bg-[#FAF3E6] p-2.5"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[#D97724]" />
          <input
            type="text"
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Ngobrol ke Capy: mis. 'udah belajar peluang kemarin ganti yuk', 'hari ini capek kosongin', 'besok geser lusa'..."
            aria-label="Asisten AI Jadwal Belajar"
            className="pixel-input min-w-0 flex-1 px-2.5 py-1.5 text-xs"
          />
          <PixelButton
            type="submit"
            variant="primary"
            size="sm"
            loading={adjusting}
          >
            Atur Otomatis
          </PixelButton>
        </form>

        {assistantReply && (
          <div className="mt-2 border border-[#3A7D44]/60 bg-[#e7f6e9] p-2.5 text-xs text-[#173a1d] space-y-1">
            <p className="font-bold">Capy AI: {assistantReply.summary}</p>
            {assistantReply.changes && assistantReply.changes.length > 0 && (
              <ul className="list-disc pl-4 text-[11px] space-y-0.5">
                {assistantReply.changes.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Senin - Minggu 7-Day Grid */}
        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {dayBuckets.map((bucket) => {
            const isToday = bucket.dateIso === todayIso;
            const isConfigRest =
              config.restDay !== "None" && bucket.dayLabel === config.restDay;
            const isManualRecharge = rechargeDates.includes(bucket.dateIso);
            const isRechargeState =
              isManualRecharge || (isConfigRest && bucket.sessions.length === 0);
            const doneInDay = bucket.sessions.filter((s) => s.completed).length;

            return (
              <section
                key={bucket.dateIso}
                className={`rpg-subcard min-w-0 flex flex-col border bg-[#FAF3E6] ${
                  isToday ? "border-2 border-[#D97724]" : "border-[#5C4033]/50"
                }`}
              >
                <header
                  className={`flex items-center justify-between gap-2 border-b border-[#5C4033]/35 px-3 py-2 ${
                    isToday
                      ? "bg-[#D97724] text-[#FFFDF9]"
                      : isRechargeState
                        ? "bg-[#3A7D44] text-[#FFFDF9]"
                        : "bg-[#2D1B10] text-[#FFFDF9]"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#E9A825]" />
                    <div className="min-w-0">
                      <h3 className="font-pixel text-[10px] text-[#E9A825]">
                        {bucket.dayLabel.toUpperCase()}
                      </h3>
                      <p className="text-[10px] text-[#f5e7d0]">
                        {bucket.dateIso}
                        {isToday ? " • Hari Ini" : ""}
                      </p>
                    </div>
                  </div>
                  <span className="whitespace-nowrap shrink-0 border border-[#FFFDF9]/40 bg-[#1e120a] px-1.5 py-0.5 font-pixel text-[8px] text-[#FFFDF9]">
                    {isRechargeState ? "RECHARGE" : `${doneInDay}/${bucket.sessions.length}`}
                  </span>
                </header>

                <div className="p-2.5 flex-1">
                  {isRechargeState && bucket.sessions.length === 0 ? (
                    <div className="border-2 border-dashed border-[#3A7D44]/60 bg-[#e7f6e9] p-3 text-center text-xs text-[#173a1d] space-y-1.5">
                      <div className="inline-flex items-center gap-1.5 font-pixel text-[9px] text-[#23572b]">
                        <Coffee className="h-3.5 w-3.5" />
                        <span>HARI ISTIRAHAT CAPY (RECHARGE)</span>
                      </div>
                      <div className="inline-flex items-center gap-1 border border-[#3A7D44] bg-[#FFFDF9] px-2 py-0.5 text-[10px] font-bold text-[#173a1d]">
                        <ShieldCheck className="h-3 w-3 text-[#3A7D44]" />
                        <span>Perisai Istirahat Capy — Streak Aman!</span>
                      </div>
                      <p className="text-[11px] leading-snug">
                        Jadwal hari ini dikosongkan tanpa penalti streak. Topik digeser ke hari aktif berikutnya.
                      </p>
                      {isManualRecharge && (
                        <button
                          type="button"
                          onClick={() =>
                            handleReactivateDay(bucket.dateIso, bucket.dayLabel)
                          }
                          className="mt-1 border border-[#3A7D44] bg-[#FFFDF9] px-2 py-0.5 text-[10px] font-bold text-[#173a1d] cursor-pointer hover:bg-[#c7e6cb]"
                        >
                          Aktifkan Hari Ini
                        </button>
                      )}
                    </div>
                  ) : bucket.sessions.length === 0 ? (
                    <div className="py-4 text-center text-xs text-[var(--ink-muted)] space-y-1">
                      <p className="font-bold">Jadwal Kosong</p>
                      <p className="text-[11px]">
                        Klik Ganti Materi untuk menambah topik Bagian A-H.
                      </p>
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {bucket.sessions.map((session) => (
                        <li
                          key={session.id}
                          className={`rpg-surface border p-2 text-xs transition-colors ${
                            session.completed
                              ? "border-[#3A7D44]/60 bg-[#e7f6e9]/60"
                              : "border-[#5C4033]/50 bg-[#FFFDF9]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleSession(session.id)}
                            className="flex w-full items-start gap-2 text-left cursor-pointer"
                          >
                            {session.completed ? (
                              <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#3A7D44]" />
                            ) : (
                              <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97724]" />
                            )}
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--ink-muted)]">
                                <span className="inline-flex items-center gap-1 whitespace-nowrap font-bold text-[#D97724]">
                                  <Clock className="h-3 w-3 shrink-0" />
                                  {session.startTime} ({session.durationMins}m)
                                </span>
                                <span className="whitespace-nowrap shrink-0 border border-[#5C4033]/50 px-1 py-0.2 text-[9px] font-semibold">
                                  {session.playlistName}
                                </span>
                              </div>
                              <p
                                className={`font-bold leading-snug ${
                                  session.completed
                                    ? "line-through text-[#3A7D44]"
                                    : ""
                                }`}
                              >
                                {session.title}
                              </p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Day Card Actions: 5 Quick Mood & Condition Buttons */}
                <div className="border-t border-[#5C4033]/35 px-2.5 py-2 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1">
                    {!isRechargeState && (
                      <button
                        type="button"
                        onClick={() =>
                          handleMarkRechargeDay(bucket.dateIso, bucket.dayLabel)
                        }
                        className="inline-flex items-center gap-1 border border-[#3A7D44]/50 bg-[#e7f6e9] px-2 py-1 text-[10px] font-bold text-[#173a1d] cursor-pointer hover:bg-[#c7e6cb]"
                      >
                        <Coffee className="h-3 w-3 shrink-0" />
                        <span>Lagi Capek / Kosongin Hari Ini</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        handleSkipAndPullNext(bucket.dateIso, bucket.dayLabel)
                      }
                      className="inline-flex items-center gap-1 border border-[#5C4033]/40 bg-[#FFFDF9] px-2 py-1 text-[10px] font-bold text-[#2D1B10] cursor-pointer hover:border-[#D97724]"
                    >
                      <FastForward className="h-3 w-3 shrink-0 text-[#D97724]" />
                      <span>Udah Belajar Kemarin / Skip</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleLightMode15m(bucket.dateIso, bucket.dayLabel)
                      }
                      className="inline-flex items-center gap-1 border border-[#5C4033]/40 bg-[#FFFDF9] px-2 py-1 text-[10px] font-bold text-[#2D1B10] cursor-pointer hover:border-[#3A7D44]"
                    >
                      <Feather className="h-3 w-3 shrink-0 text-[#3A7D44]" />
                      <span>Lagi Sibuk (Mode Ringan 15m)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleBoostPlusOne(bucket.dateIso, bucket.dayLabel)
                      }
                      className="inline-flex items-center gap-1 border border-[#5C4033]/40 bg-[#FFFDF9] px-2 py-1 text-[10px] font-bold text-[#2D1B10] cursor-pointer hover:border-[#D97724]"
                    >
                      <Zap className="h-3 w-3 shrink-0 text-[#E9A825]" />
                      <span>Lagi Semangat (+1 Materi)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openSwapModal(bucket.dateIso)}
                      className="inline-flex items-center gap-1 border border-[#3B2314]/50 bg-[#FFFDF9] px-2 py-1 text-[10px] font-bold text-[#2D1B10] cursor-pointer hover:border-[#D97724] hover:text-[#D97724]"
                    >
                      <BookOpen className="h-3 w-3 shrink-0" />
                      <span>Ganti Materi</span>
                    </button>
                  </div>

                  <div className="flex justify-end">
                    <Link
                      href="/materials"
                      className="text-[10px] font-bold text-[#D97724] hover:underline"
                    >
                      Bank Materi &rarr;
                    </Link>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </PixelCard>

      {/* Ganti Materi Modal (Bagian A-H) */}
      <PixelModal
        open={Boolean(swapBucket)}
        onClose={() => setSwapTargetDate(null)}
        title={
          swapBucket
            ? `GANTI MATERI • ${swapBucket.dayLabel.toUpperCase()}`
            : "GANTI MATERI"
        }
      >
        {swapBucket && (
          <div className="space-y-3">
            {/* Slot selector */}
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-[var(--ink-muted)]">
                Pilih sesi yang ingin diganti atau tambah sesi baru:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {swapBucket.sessions.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSwapSlotId(s.id)}
                    className={`border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                      swapSlotId === s.id
                        ? "border-[#D97724] bg-[#D97724] text-[#FFFDF9]"
                        : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6]"
                    }`}
                  >
                    Sesi {idx + 1}: {s.title.slice(0, 18)}
                    {s.title.length > 18 ? "..." : ""}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSwapSlotId("__NEW__")}
                  className={`border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                    swapSlotId === "__NEW__"
                      ? "border-[#3A7D44] bg-[#3A7D44] text-[#FFFDF9]"
                      : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6]"
                  }`}
                >
                  + Tambah Sesi Baru
                </button>
              </div>
            </div>

            {/* Bagian A-H Tabs */}
            <div className="space-y-1">
              <p className="text-[11px] font-bold text-[var(--ink-muted)]">
                Pilih Bagian (A-H):
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {UTBK_SECTIONS.map((sec) => (
                  <button
                    key={sec.code}
                    type="button"
                    onClick={() => setSwapSection(sec.code)}
                    title={sec.title}
                    className={`border px-2 py-1 text-center text-[10px] font-bold cursor-pointer ${
                      swapSection === sec.code
                        ? "border-[#3B2314] bg-[#2D1B10] text-[#E9A825]"
                        : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6]"
                    }`}
                  >
                    Bagian {sec.code}
                  </button>
                ))}
              </div>
              <p className="text-[11px] font-semibold text-[#D97724]">
                {UTBK_SECTIONS.find((s) => s.code === swapSection)?.title}
              </p>
            </div>

            {/* Search submateri */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c583a]" />
              <input
                type="text"
                value={swapSearch}
                onChange={(e) => setSwapSearch(e.target.value)}
                placeholder="Cari submateri di bagian ini..."
                className="pixel-input w-full pl-8 pr-2.5 py-1.5 text-xs"
              />
            </div>

            {/* Submateri list */}
            <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
              {filteredSwapItems.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--ink-muted)]">
                  Tidak ada submateri yang cocok.
                </p>
              ) : (
                filteredSwapItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePickSubmateri(item)}
                    className="rpg-subcard flex w-full items-center justify-between gap-2 border border-[#5C4033]/40 bg-[#FAF3E6] px-2.5 py-1.5 text-left text-xs cursor-pointer hover:border-[#D97724]"
                  >
                    <div className="min-w-0">
                      <p className="font-bold truncate">{item.title}</p>
                      <p className="text-[10px] text-[var(--ink-muted)] truncate">
                        {item.topicGroup}
                      </p>
                    </div>
                    <PixelBadge
                      tone={
                        item.priority === "P1"
                          ? "berry"
                          : item.priority === "P2"
                            ? "amber"
                            : "wood"
                      }
                    >
                      {item.priority}
                    </PixelBadge>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </PixelModal>
    </div>
  );
}
