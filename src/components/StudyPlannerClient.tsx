"use client";

import React, { useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  DAYS_OF_WEEK,
  DEFAULT_PLANNER_CONFIG,
  fallbackAdjustSchedule,
  generateSevenDayPlan,
  groupSessionsIntoSevenDays,
  pickReplacementSubmateri,
  type DayName,
  type FeedbackPreview,
  type PlannedSession,
  type PlannerConfig,
} from "@/lib/planner";
import { CURRICULUM_PLAYLISTS, type PlaylistId } from "@/lib/curriculum-153";
import type { UnderstandingLevel } from "@/lib/types";
import { PixelIcon, type PixelIconName } from "./ui/PixelIcons";
import { PixelBadge, PixelButton, PixelCard, useToast } from "./ui/PixelUI";

interface QuickMoodChip {
  id: string;
  label: string;
  prompt: string;
  icon: PixelIconName;
}

const QUICK_MOOD_CHIPS: QuickMoodChip[] = [
  {
    id: "mager-today",
    label: "Lagi Capek / Mager (Ringankan Hari Ini)",
    prompt: "hari ini lagi capek dan mager banget, ringankan jadi 1 sesi santai 25 menit aja",
    icon: "tea",
  },
  {
    id: "weak-subtest",
    label: "Ngebut Subtes Lemah Minggu Ini",
    prompt: "minggu ini mau ngebut fokus ke subtes paling lemah aku",
    icon: "flame",
  },
  {
    id: "weekend-off",
    label: "Liburkan Akhir Pekan",
    prompt: "liburkan akhir pekan sabtu minggu kosongin buat istirahat",
    icon: "leaf",
  },
  {
    id: "chill-mode",
    label: "Mode Santai (1 Sesi/Hari)",
    prompt: "mode santai aja 1 sesi per hari biar gak burnout",
    icon: "burrow",
  },
];

export function StudyPlannerClient({
  userId,
  initialConfig,
  initialSessions,
  statusBySubmateriId,
  schemaReady,
}: {
  userId: string;
  initialConfig: PlannerConfig;
  initialSessions: PlannedSession[];
  statusBySubmateriId: Record<string, UnderstandingLevel>;
  schemaReady: boolean;
}) {
  const { pushToast } = useToast();

  const [config, setConfig] = useState<PlannerConfig>(initialConfig);
  const [sessions, setSessions] = useState<PlannedSession[]>(() =>
    initialSessions.length > 0
      ? initialSessions
      : generateSevenDayPlan(initialConfig, statusBySubmateriId)
  );
  const [saving, setSaving] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);

  // Capy AI Schedule Assistant state
  const [feedbackText, setFeedbackText] = useState("");
  const [adjusting, setAdjusting] = useState(false);
  const [preview, setPreview] = useState<FeedbackPreview | null>(null);

  const sevenDayBuckets = useMemo(
    () => groupSessionsIntoSevenDays(sessions),
    [sessions]
  );

  const previewBuckets = useMemo(
    () => (preview ? groupSessionsIntoSevenDays(preview.nextSessions) : []),
    [preview]
  );

  async function persistPlan(
    nextConfig: PlannerConfig,
    nextSessions: PlannedSession[],
    lightModeDate?: string | null
  ) {
    if (!schemaReady) {
      pushToast(
        "Updated locally. Run supabase/phase2_complete_migration.sql to save permanently.",
        "info"
      );
      return;
    }

    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("study_plans")
        .upsert(
          {
            user_id: userId,
            config: nextConfig,
            sessions: nextSessions,
            light_mode_date: lightModeDate ?? null,
          },
          { onConflict: "user_id" }
        )
        .select("id")
        .single();

      if (error) {
        pushToast(error.message, "error");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateSchedule() {
    const generated = generateSevenDayPlan(config, statusBySubmateriId);
    setSessions(generated);
    setPreview(null);
    await persistPlan(config, generated);
    pushToast("Jadwal 7 hari baru berhasil dibuat!", "success");
  }

  async function requestAiScheduleAdjustment(rawPrompt: string) {
    const cleaned = rawPrompt.trim();
    if (!cleaned) return;
    setAdjusting(true);
    setFeedbackText(cleaned);

    try {
      const res = await fetch("/api/adjust-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          feedbackText: cleaned,
          config,
          sessions,
          statusBySubmateriId,
        }),
      });

      if (!res.ok) {
        const fb = fallbackAdjustSchedule(
          cleaned,
          config,
          sessions,
          statusBySubmateriId
        );
        setPreview(fb);
        return;
      }

      const data = await res.json();
      if (data?.ok && Array.isArray(data.nextSessions)) {
        setPreview({
          summary: data.summary,
          changes: Array.isArray(data.changes) ? data.changes : [],
          nextConfig: data.nextConfig ?? config,
          nextSessions: data.nextSessions,
          source: data.source === "gemini" ? "gemini" : "fallback",
        });
      } else {
        const fb = fallbackAdjustSchedule(
          cleaned,
          config,
          sessions,
          statusBySubmateriId
        );
        setPreview(fb);
      }
    } catch {
      const fb = fallbackAdjustSchedule(
        cleaned,
        config,
        sessions,
        statusBySubmateriId
      );
      setPreview(fb);
    } finally {
      setAdjusting(false);
    }
  }

  function handleFeedbackSubmit(e: React.FormEvent) {
    e.preventDefault();
    void requestAiScheduleAdjustment(feedbackText);
  }

  async function handleApplyPreview() {
    if (!preview) return;
    setConfig(preview.nextConfig);
    setSessions(preview.nextSessions);
    await persistPlan(preview.nextConfig, preview.nextSessions);
    pushToast("Jadwal 7 hari diperbarui sesuai arahan Capy!", "success");
    setPreview(null);
    setFeedbackText("");
  }

  async function handleDeferToTomorrow(sessionId: string) {
    const updated = sessions.map((s) => {
      if (s.id !== sessionId) return s;
      const d = new Date(`${s.dateIso}T00:00:00`);
      d.setDate(d.getDate() + 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const map: DayName[] = [
        "Minggu",
        "Senin",
        "Selasa",
        "Rabu",
        "Kamis",
        "Jumat",
        "Sabtu",
      ];
      return {
        ...s,
        dayIndex: s.dayIndex + 1,
        dateIso: `${y}-${m}-${day}`,
        dayLabel: map[d.getDay()],
      };
    });
    setSessions(updated);
    await persistPlan(config, updated);
    pushToast("Sesi dipindahkan ke besok.", "info");
  }

  async function handleSwapTopic(sessionId: string) {
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return;
    const usedIds = new Set(sessions.map((s) => s.submateriId));
    const replacement = pickReplacementSubmateri(
      target.submateriId,
      target.playlistId,
      statusBySubmateriId,
      usedIds
    );
    if (!replacement) {
      pushToast("Tidak ada topik lain untuk ditukar di playlist ini.", "info");
      return;
    }

    const updated = sessions.map((s) =>
      s.id === sessionId
        ? {
            ...s,
            submateriId: replacement.id,
            title: replacement.title,
            playlistId: replacement.playlistId,
            playlistName: replacement.playlistName,
          }
        : s
    );
    setSessions(updated);
    await persistPlan(config, updated);
    pushToast(`Topik ditukar ke: ${replacement.title}`, "success");
  }

  async function handleToggleComplete(sessionId: string) {
    const updated = sessions.map((s) =>
      s.id === sessionId ? { ...s, completed: !s.completed } : s
    );
    setSessions(updated);
    await persistPlan(config, updated);
  }

  const completedCount = sessions.filter((s) => s.completed).length;

  return (
    <div className="space-y-5">
      <PixelCard
        title="7-DAY UTBK STUDY PLANNER"
        subtitle="Curhat aja santai ke Capy — jadwal 7 hari langsung disesuaikan tanpa ribet."
        badge={
          <div className="flex items-center gap-2">
            <PixelBadge tone="moss">
              {completedCount}/{sessions.length} DONE
            </PixelBadge>
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setManualOpen((prev) => !prev)}
            >
              <PixelIcon name="gear" className="h-3.5 w-3.5" />
              <span>{manualOpen ? "TUTUP MANUAL" : "ATUR MANUAL"}</span>
            </PixelButton>
          </div>
        }
      >
        {/* Capy AI Schedule Assistant (Front & Center, Zero Friction) */}
        <div className="border-3 border-[#3b261c] bg-[#faf3e6] p-4 shadow-[0_3px_0_0_#3b261c]">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <PixelIcon name="speech" className="h-4 w-4" />
              <span className="font-pixel text-[10px] text-[#3b261c]">
                CAPY AI SCHEDULE ASSISTANT
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#8c583a]">
              Bahasa santai, typo, atau 1-klik tombol di bawah — semua masuk akal!
            </span>
          </div>

          {/* 1-Click Quick Mood / Action Chips */}
          <div className="mb-3 flex flex-wrap gap-2">
            {QUICK_MOOD_CHIPS.map((chip) => (
              <button
                key={chip.id}
                type="button"
                disabled={adjusting}
                onClick={() => void requestAiScheduleAdjustment(chip.prompt)}
                className="pixel-btn inline-flex items-center gap-1.5 bg-[#fffdf9] px-2.5 py-1.5 text-xs font-bold text-[#3b261c] hover:bg-[#ffd166] disabled:opacity-50 cursor-pointer"
              >
                <PixelIcon name={chip.icon} className="h-3.5 w-3.5" />
                <span>{chip.label}</span>
              </button>
            ))}
          </div>

          {/* Casual Natural-Language Input */}
          <form onSubmit={handleFeedbackSubmit} className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="capy-ai-schedule-input" className="sr-only">
              Minta Capy ubah jadwal
            </label>
            <input
              id="capy-ai-schedule-input"
              type="text"
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder='Contoh: "besok mager banget dikitin dong", "rabu ada TO akbar jd libur", "pindah jam 8 malem"...'
              className="pixel-input min-w-0 flex-1 bg-[#FFFDF9] px-3 py-2 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
            />
            <PixelButton
              type="submit"
              variant="moss"
              size="sm"
              loading={adjusting}
              disabled={!feedbackText.trim() || adjusting}
            >
              <PixelIcon name="send" className="h-3.5 w-3.5" />
              <span>{adjusting ? "MIKIR..." : "ATUR JADWAL"}</span>
            </PixelButton>
          </form>

          {/* Crystal-Clear Preview -> Apply / Batal Confirmation Card */}
          {preview && (
            <div className="mt-3.5 border-3 border-[#2d6336] bg-[#e7f6e9] p-3.5 text-xs text-[#173a1d] shadow-[0_3px_0_0_#2d6336]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-pixel text-[9px] text-[#2d6336]">
                  PREVIEW PERUBAHAN JADWAL
                </span>
                <PixelBadge tone={preview.source === "gemini" ? "moss" : "amber"}>
                  {preview.source === "gemini" ? "CAPY AI" : "SMART FALLBACK"}
                </PixelBadge>
              </div>

              <p className="mt-1.5 text-sm font-bold text-[#173a1d]">
                {preview.summary}
              </p>

              {preview.changes.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#173a1d]">
                  {preview.changes.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              )}

              {/* Compact 7-day count diff strip */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {previewBuckets.map((day) => (
                  <span
                    key={day.dateIso}
                    className="border border-[#2d6336] bg-[#fffdf9] px-2 py-0.5 text-[10px] font-bold text-[#173a1d]"
                  >
                    {day.dayLabel.slice(0, 3)}:{" "}
                    {day.sessions.length === 0
                      ? "Libur"
                      : `${day.sessions.length} sesi`}
                  </span>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <PixelButton
                  type="button"
                  variant="moss"
                  size="sm"
                  loading={saving}
                  onClick={handleApplyPreview}
                >
                  <PixelIcon name="check" className="h-3.5 w-3.5" />
                  <span>APPLY JADWAL</span>
                </PixelButton>
                <PixelButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setPreview(null)}
                >
                  BATAL
                </PixelButton>
              </div>
            </div>
          )}
        </div>

        {/* Optional Collapsible Manual Generator Settings */}
        {manualOpen && (
          <div className="mt-4 border-2 border-[#d4be98] bg-[#faf3e6] p-3.5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <label
                  htmlFor="plan-wd"
                  className="mb-1 block text-[11px] font-bold text-[#3b261c]"
                >
                  Weekday (Jam)
                </label>
                <input
                  id="plan-wd"
                  type="number"
                  step={0.5}
                  min={0.5}
                  max={8}
                  value={config.weekdayHours}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      weekdayHours: Number(e.target.value) || 1,
                    }))
                  }
                  className="pixel-input w-full bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#3B261C]"
                />
              </div>

              <div>
                <label
                  htmlFor="plan-we"
                  className="mb-1 block text-[11px] font-bold text-[#3b261c]"
                >
                  Weekend (Jam)
                </label>
                <input
                  id="plan-we"
                  type="number"
                  step={0.5}
                  min={0.5}
                  max={10}
                  value={config.weekendHours}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      weekendHours: Number(e.target.value) || 2,
                    }))
                  }
                  className="pixel-input w-full bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#3B261C]"
                />
              </div>

              <div>
                <label
                  htmlFor="plan-dur"
                  className="mb-1 block text-[11px] font-bold text-[#3b261c]"
                >
                  Durasi Sesi
                </label>
                <select
                  id="plan-dur"
                  value={config.sessionDurationMins}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      sessionDurationMins: Number(e.target.value) as 25 | 40 | 50 | 60,
                    }))
                  }
                  className="pixel-input w-full bg-[#FFFDF9] px-2 py-1.5 text-xs text-[#3B261C]"
                >
                  {[25, 40, 50, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} menit
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="plan-start"
                  className="mb-1 block text-[11px] font-bold text-[#3b261c]"
                >
                  Jam Mulai
                </label>
                <input
                  id="plan-start"
                  type="time"
                  value={config.startTime}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, startTime: e.target.value }))
                  }
                  className="pixel-input w-full bg-[#FFFDF9] px-2 py-1.5 text-xs text-[#3B261C]"
                />
              </div>

              <div>
                <label
                  htmlFor="plan-rest"
                  className="mb-1 block text-[11px] font-bold text-[#3b261c]"
                >
                  Hari Istirahat
                </label>
                <select
                  id="plan-rest"
                  value={config.restDay}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      restDay: e.target.value as DayName | "None",
                    }))
                  }
                  className="pixel-input w-full bg-[#FFFDF9] px-2 py-1.5 text-xs text-[#3B261C]"
                >
                  <option value="None">Tanpa Libur</option>
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="plan-focus"
                  className="mb-1 block text-[11px] font-bold text-[#3b261c]"
                >
                  Fokus Playlist
                </label>
                <select
                  id="plan-focus"
                  value={config.focusPlaylist}
                  onChange={(e) =>
                    setConfig((c) => ({
                      ...c,
                      focusPlaylist: e.target.value as PlaylistId | "ALL",
                    }))
                  }
                  className="pixel-input w-full bg-[#FFFDF9] px-2 py-1.5 text-xs text-[#3B261C]"
                >
                  <option value="ALL">Semua Seimbang</option>
                  {CURRICULUM_PLAYLISTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-3 flex justify-end">
              <PixelButton
                type="button"
                variant="primary"
                size="sm"
                loading={saving}
                onClick={handleGenerateSchedule}
              >
                <PixelIcon name="calendar" className="h-3.5 w-3.5" />
                <span>GENERATE ULANG 7 HARI</span>
              </PixelButton>
            </div>
          </div>
        )}

        {/* 7-Day Schedule Cards (Shows Rest Days Clearly + Done / Besok / Tukar) */}
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          {sevenDayBuckets.map((day, idx) => (
            <section
              key={day.dateIso}
              className="border-3 border-[#3b261c] bg-[#faf3e6] p-3.5"
            >
              <div className="mb-2.5 flex items-center justify-between border-b border-[#e3d2b4] pb-2">
                <h3 className="font-pixel text-[10px] text-[#3b261c]">
                  {idx === 0 ? "HARI INI · " : idx === 1 ? "BESOK · " : ""}
                  {day.dayLabel.toUpperCase()} · {day.dateIso}
                </h3>
                <PixelBadge tone={day.sessions.length === 0 ? "wood" : "amber"}>
                  {day.sessions.length === 0
                    ? "LIBUR"
                    : `${day.sessions.length} SESI`}
                </PixelBadge>
              </div>

              {day.sessions.length === 0 ? (
                <div className="flex items-center gap-2 border-2 border-dashed border-[#d4be98] bg-[#fffdf9] p-3 text-xs text-[#8c583a]">
                  <PixelIcon name="tea" className="h-4 w-4 shrink-0" />
                  <span>Hari istirahat / kosong. Recharge energi dulu ya!</span>
                </div>
              ) : (
                <ul className="space-y-2">
                  {day.sessions.map((session) => (
                    <li
                      key={session.id}
                      className={`flex items-start justify-between gap-2 border-2 p-2.5 text-xs ${
                        session.completed
                          ? "border-[#2d6336] bg-[#e7f6e9]"
                          : "border-[#d4be98] bg-[#fffdf9]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-pixel text-[8px] text-[#8c583a]">
                          {session.startTime} · {session.durationMins}M ·{" "}
                          {session.playlistName.toUpperCase()}
                        </p>
                        <p
                          className={`mt-1 font-bold ${
                            session.completed
                              ? "line-through text-[#2d6336]"
                              : "text-[#2a1810]"
                          }`}
                        >
                          {session.title}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void handleToggleComplete(session.id)}
                          className="border border-[#2d6336] bg-[#c7e6cb] px-2 py-1 text-[10px] font-bold text-[#173a1d] cursor-pointer"
                        >
                          {session.completed ? "Undo" : "Done"}
                        </button>
                        {!session.completed && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleDeferToTomorrow(session.id)}
                              className="border border-[#8c583a] bg-[#faf3e6] px-2 py-1 text-[10px] font-bold text-[#3b261c] hover:bg-[#ffd166] cursor-pointer"
                            >
                              Besok
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSwapTopic(session.id)}
                              title="Tukar ke topik lain"
                              className="border border-[#8c583a] bg-[#fffdf9] px-2 py-1 text-[10px] font-bold text-[#6e4e37] hover:bg-[#f4e6cc] cursor-pointer"
                            >
                              Tukar
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </PixelCard>
    </div>
  );
}

export { DEFAULT_PLANNER_CONFIG };
