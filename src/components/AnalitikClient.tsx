"use client";

import React, { useMemo, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ALL_SUBMATERI, CURRICULUM_PLAYLISTS } from "@/lib/curriculum-153";
import type { TryoutLogRow, UserSubmateriProgressRow } from "@/lib/types";
import { PixelIcon } from "./ui/PixelIcons";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelProgressBar,
  useToast,
} from "./ui/PixelUI";

const SUBTEST_KEYS = [
  { key: "pu", label: "PU" },
  { key: "ppu", label: "PPU" },
  { key: "pbm", label: "PBM" },
  { key: "pk", label: "PK" },
  { key: "lbi", label: "LBI" },
  { key: "lbe", label: "LBE" },
  { key: "pm", label: "PM" },
] as const;

export function AnalitikClient({
  userId,
  initialLogs,
  progressRows,
  schemaReady,
}: {
  userId: string;
  initialLogs: TryoutLogRow[];
  progressRows: UserSubmateriProgressRow[];
  schemaReady: boolean;
}) {
  const { pushToast } = useToast();
  const [logs, setLogs] = useState<TryoutLogRow[]>(initialLogs);
  const [title, setTitle] = useState("");
  const [takenDate, setTakenDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [targetScore, setTargetScore] = useState(700);
  const [scores, setScores] = useState({
    pu: 600,
    ppu: 600,
    pbm: 600,
    pk: 600,
    lbi: 600,
    lbe: 600,
    pm: 600,
  });
  const [saving, setSaving] = useState(false);

  const latestLog = logs[logs.length - 1] ?? null;

  const statusMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of progressRows) m.set(r.submateri_id, r.status);
    return m;
  }, [progressRows]);

  async function handleAddTryout(e: React.FormEvent) {
    e.preventDefault();
    if (!schemaReady) {
      pushToast(
        "Run supabase/phase2_complete_migration.sql in Supabase SQL Editor first.",
        "error"
      );
      return;
    }

    const avg = Math.round(
      (scores.pu +
        scores.ppu +
        scores.pbm +
        scores.pk +
        scores.lbi +
        scores.lbe +
        scores.pm) /
        7
    );

    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("tryout_logs")
        .insert({
          user_id: userId,
          title: title.trim() || `Tryout #${logs.length + 1}`,
          taken_date: takenDate,
          ...scores,
          target_score: Math.min(1000, Math.max(0, Number(targetScore) || 700)),
          average_score: avg,
        })
        .select(
          "id, user_id, title, taken_date, pu, ppu, pbm, pk, lbi, lbe, pm, target_score, average_score, created_at"
        )
        .single<TryoutLogRow>();

      if (error || !data) {
        pushToast(error?.message ?? "Failed to save tryout.", "error");
        return;
      }

      setLogs((prev) => [...prev, data]);
      setTitle("");
      pushToast(`Tryout logged! Average score: ${avg}/1000.`, "success");
    } finally {
      setSaving(false);
    }
  }

  // Lightweight SVG polyline coordinates for Score Trend Chart
  const trendPoints = useMemo(() => {
    if (logs.length === 0) return "";
    const w = 480;
    const h = 130;
    const padX = 24;
    const padY = 14;
    return logs
      .map((log, idx) => {
        const x =
          logs.length === 1
            ? w / 2
            : padX + (idx / (logs.length - 1)) * (w - padX * 2);
        const y = h - padY - (log.average_score / 1000) * (h - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [logs]);

  return (
    <div className="space-y-5">
      <PixelCard
        title="ANALITIK TRYOUT UTBK (7 SUBTES)"
        subtitle="Log tryout scores (0–1000), compare against target, and track playlist mastery."
        badge={
          <PixelBadge tone="amber">
            {logs.length} TRYOUT LOGGED
          </PixelBadge>
        }
      >
        {/* Log New Tryout Form */}
        <form
          onSubmit={handleAddTryout}
          className="space-y-4 border-2 border-[#d4be98] bg-[#faf3e6] p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="to-title"
                className="mb-1 block text-xs font-bold text-[#3b261c]"
              >
                Nama Tryout
              </label>
              <input
                id="to-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Tryout SNBT #1"
                className="pixel-input w-full bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
              />
            </div>

            <div>
              <label
                htmlFor="to-date"
                className="mb-1 block text-xs font-bold text-[#3b261c]"
              >
                Tanggal
              </label>
              <input
                id="to-date"
                type="date"
                value={takenDate}
                onChange={(e) => setTakenDate(e.target.value)}
                className="pixel-input w-full bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#3B261C]"
              />
            </div>

            <div>
              <label
                htmlFor="to-target"
                className="mb-1 block text-xs font-bold text-[#3b261c]"
              >
                Target Skor (0–1000)
              </label>
              <input
                id="to-target"
                type="number"
                min={0}
                max={1000}
                value={targetScore}
                onChange={(e) => setTargetScore(Number(e.target.value))}
                className="pixel-input w-full bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#3B261C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
            {SUBTEST_KEYS.map(({ key, label }) => (
              <div key={key}>
                <label
                  htmlFor={`to-${key}`}
                  className="mb-1 block font-pixel text-[9px] text-[#5c3a21]"
                >
                  {label}
                </label>
                <input
                  id={`to-${key}`}
                  type="number"
                  min={0}
                  max={1000}
                  value={scores[key]}
                  onChange={(e) =>
                    setScores((prev) => ({
                      ...prev,
                      [key]: Math.min(1000, Math.max(0, Number(e.target.value) || 0)),
                    }))
                  }
                  className="pixel-input w-full bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#3B261C]"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <PixelButton type="submit" variant="moss" size="sm" loading={saving}>
              <PixelIcon name="chart" className="h-3.5 w-3.5" />
              <span>SIMPAN SKOR TRYOUT</span>
            </PixelButton>
          </div>
        </form>

        {/* Score Trend Chart + Target Comparison Bars */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="border-2 border-[#3b261c] bg-[#fffdf9] p-4 lg:col-span-6">
            <p className="mb-3 font-pixel text-[10px] text-[#3b261c]">
              SCORE TREND (AVERAGE 0–1000)
            </p>
            {logs.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#6e4e37]">
                Log tryout pertamamu di atas untuk melihat grafik tren skor.
              </p>
            ) : (
              <svg
                viewBox="0 0 480 130"
                className="h-36 w-full border border-[#e3d2b4] bg-[#faf3e6]"
              >
                <line
                  x1="24"
                  y1={130 - 14 - ((latestLog?.target_score ?? 700) / 1000) * 102}
                  x2="456"
                  y2={130 - 14 - ((latestLog?.target_score ?? 700) / 1000) * 102}
                  stroke="#c84b31"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                />
                {logs.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#4e8b57"
                    strokeWidth="3"
                    points={trendPoints}
                  />
                )}
                {logs.map((log, idx) => {
                  const x =
                    logs.length === 1
                      ? 240
                      : 24 + (idx / (logs.length - 1)) * 432;
                  const y = 130 - 14 - (log.average_score / 1000) * 102;
                  return (
                    <g key={log.id}>
                      <rect
                        x={x - 4}
                        y={y - 4}
                        width="8"
                        height="8"
                        fill="#d97724"
                        stroke="#3b261c"
                        strokeWidth="1.5"
                      />
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          <div className="border-2 border-[#3b261c] bg-[#fffdf9] p-4 lg:col-span-6">
            <p className="mb-3 font-pixel text-[10px] text-[#3b261c]">
              LATEST TRYOUT VS TARGET ({latestLog?.target_score ?? targetScore})
            </p>
            {!latestLog ? (
              <p className="py-8 text-center text-xs text-[#6e4e37]">
                Belum ada data skor subtes.
              </p>
            ) : (
              <div className="space-y-2">
                {SUBTEST_KEYS.map(({ key, label }) => {
                  const val = latestLog[key];
                  const hitTarget = val >= latestLog.target_score;
                  return (
                    <PixelProgressBar
                      key={key}
                      value={val}
                      max={1000}
                      label={`${label} (${hitTarget ? "Target Tercapai" : `Kurang ${latestLog.target_score - val}`})`}
                      tone={hitTarget ? "moss" : "amber"}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* 4-Playlist Mastery Progress */}
        <div className="mt-5 border-2 border-[#3b261c] bg-[#faf3e6] p-4">
          <p className="mb-3 font-pixel text-[10px] text-[#3b261c]">
            PLAYLIST CURRICULUM MASTERY (153 SUBMATERI)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CURRICULUM_PLAYLISTS.map((pl) => {
              const items = ALL_SUBMATERI.filter((i) => i.playlistId === pl.id);
              const mastered = items.filter((i) => {
                const st = statusMap.get(i.id);
                return st === "paham" || st === "cukup";
              }).length;
              return (
                <PixelProgressBar
                  key={pl.id}
                  value={mastered}
                  max={items.length}
                  label={pl.name}
                  tone="moss"
                />
              );
            })}
          </div>
        </div>
      </PixelCard>
    </div>
  );
}
