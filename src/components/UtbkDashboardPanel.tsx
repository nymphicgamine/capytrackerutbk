"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  HelpCircle,
  Layers,
  Scale,
  Sparkles,
} from "lucide-react";
import {
  PRIORITY_WEIGHTS,
  UTBK_2026_META,
  UTBK_CLUSTERS,
  type PriorityLevel,
} from "@/data/utbk2026Data";
import { formatUtbkCountdown } from "@/lib/types";
import { GUEST_READONLY_MESSAGE, isGuestUserId } from "@/lib/guest";
import { useUtbkTrackerStore } from "@/lib/useUtbkTrackerStore";
import { UtbkProgressExportModal } from "./UtbkProgressExportModal";
import {
  PixelBadge,
  PixelButton,
  PixelModal,
  PixelProgressBar,
  useToast,
} from "./ui/PixelUI";

export function UtbkDashboardPanel({
  userId,
  profileTargetDate,
  dailyStudyMins,
}: {
  userId: string;
  profileTargetDate: string | null;
  dailyStudyMins: number;
}) {
  const { pushToast } = useToast();
  const isGuest = isGuestUserId(userId);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const rawStore = useUtbkTrackerStore(userId, profileTargetDate);
  const {
    state,
    analytics,
    setWeightedMode,
    setTargetDate,
    exportJsonString,
  } = rawStore;
  const updateSubmateri: typeof rawStore.updateSubmateri = (...args) => {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    rawStore.updateSubmateri(...args);
  };
  const resetAllProgress = () => {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    rawStore.resetAllProgress();
  };
  const importJsonData: typeof rawStore.importJsonData = (jsonText) => {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return { ok: false, error: GUEST_READONLY_MESSAGE };
    }
    return rawStore.importJsonData(jsonText);
  };

  const countdown = formatUtbkCountdown(state.targetDate, dailyStudyMins);
  const { totalStats, byCluster, bySection, byPriority, nextP1, reviewQueue } =
    analytics;

  return (
    <section className="pixel-box rpg-appear min-w-0 p-3.5 sm:p-5 space-y-4">
      {/* Top Header + Mode Toggle + Single Export Modal Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#5C4033]/20 pb-3.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-pixel text-[11px] sm:text-xs text-[#D97724]">
              PETA BELAJAR UTBK-SNBT 2027
            </h2>
            <PixelBadge tone="amber">
              {UTBK_2026_META.totalQuestions} SOAL • {UTBK_2026_META.totalMinutes} MENIT
            </PixelBadge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Mode perhitungan progres"
            className="inline-flex border border-[#5C4033]/35 bg-[#FAF3E6] rpg-subcard p-0.5"
          >
            <button
              type="button"
              onClick={() => setWeightedMode(false)}
              className={`min-h-[36px] whitespace-nowrap px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                !state.weightedMode
                  ? "bg-[#2D1B10] text-[#E9A825] font-bold"
                  : "text-[#2D1B10] hover:bg-[#FFFDF9]/60"
              }`}
            >
              Standar
            </button>
            <button
              type="button"
              onClick={() => setWeightedMode(true)}
              className={`inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                state.weightedMode
                  ? "bg-[#D97724] text-[#FFFDF9] font-bold"
                  : "text-[#2D1B10] hover:bg-[#FFFDF9]/60"
              }`}
            >
              <Scale className="h-3.5 w-3.5 shrink-0" />
              <span>Berbobot</span>
            </button>
          </div>

          <PixelButton
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setExportModalOpen(true)}
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>Ekspor</span>
          </PixelButton>

          <button
            type="button"
            onClick={() => setAboutModalOpen(true)}
            aria-label="Tentang UTBK 2027 dan Legenda Prioritas"
            title="Tentang & Legenda Prioritas"
            className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-1 border border-[#5C4033]/35 bg-[#FAF3E6] rpg-subcard px-2.5 py-1.5 text-xs font-semibold text-[#6e4e37] hover:text-[#2D1B10] cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Legenda</span>
          </button>
        </div>
      </div>

      {/* Hero Step: Lanjutkan Belajar — Satu Langkah Berikutnya */}
      <div className="border border-[#5C4033]/40 bg-[#2D1B10] p-3.5 sm:p-5 text-[#FFFDF9] flex flex-col justify-between gap-3">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] text-[#E9A825]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>LANGKAH BERIKUTNYA</span>
            </span>
            {reviewQueue.length > 0 && (
              <Link
                href="/materials?review=1"
                className="whitespace-nowrap shrink-0 border border-[#E9A825]/60 bg-[#3B2314] px-2.5 py-1 text-xs font-semibold text-[#E9A825] hover:bg-[#4e301d]"
              >
                {reviewQueue.length} Perlu Review
              </Link>
            )}
          </div>

          {nextP1 ? (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <PixelBadge tone="berry">{nextP1.priority}</PixelBadge>
                <PixelBadge tone="amber">Bagian {nextP1.section}</PixelBadge>
                {nextP1.isNew && <PixelBadge tone="moss">BARU 2027</PixelBadge>}
              </div>
              <p className="pt-0.5 text-xs text-[#e8d6bc]">
                {nextP1.sectionTitle} • {nextP1.topicGroup}
              </p>
              <h3 className="text-base sm:text-lg font-bold text-[#FFFDF9] capitalize">
                {nextP1.title}
              </h3>
            </div>
          ) : (
            <p className="text-sm text-[#e8d6bc]">
              Semua submateri UTBK-SNBT 2027 sudah selesai dipelajari.
            </p>
          )}
        </div>

        {nextP1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#5C4033]/50 pt-3">
            <Link href={`/materials?section=${nextP1.section}`}>
              <PixelButton type="button" variant="primary" size="sm">
                <span>Buka Bagian {nextP1.section}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </PixelButton>
            </Link>

            <button
              type="button"
              onClick={() => {
                updateSubmateri(nextP1.id, { status: "Selesai" }, true);
                pushToast(`"${nextP1.title}" ditandai Selesai!`, "success");
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#c7e6cb] underline hover:text-[#FFFDF9] cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>Tandai Selesai</span>
            </button>
          </div>
        )}
      </div>

      {/* Compact Glanceable Progress Bar + Collapsible Detailed Stats */}
      <div className="rpg-subcard border border-[#5C4033]/25 bg-[#FAF3E6] p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm tabular-nums">
            <span>
              Total: <strong className="text-[#3A7D44]">{totalStats.pct}%</strong>{" "}
              <span className="text-[var(--ink-muted)]">
                ({totalStats.completed}/{totalStats.total})
              </span>
            </span>
            <span>
              TPS: <strong>{byCluster.TPS.pct}%</strong>
            </span>
            <span>
              Literasi: <strong>{byCluster.LBM.pct}%</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDetailsOpen((p) => !p)}
            aria-expanded={detailsOpen}
            className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#5C4033]/35 bg-[#FFFDF9] rpg-surface px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#3B2314] cursor-pointer"
          >
            <span>{detailsOpen ? "Sembunyikan Detail" : "Detail & Prioritas"}</span>
            {detailsOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <PixelProgressBar
          value={Math.round(totalStats.pct)}
          max={100}
          tone="moss"
        />

        {detailsOpen && (
          <div className="space-y-4 border-t border-[#5C4033]/15 pt-3.5">
            <div className="space-y-2.5">
              {(
                [
                  {
                    p: "P1" as PriorityLevel,
                    title: "P1 — Fondasi Wajib",
                    tone: "moss" as const,
                  },
                  {
                    p: "P2" as PriorityLevel,
                    title: "P2 — Penguat Skor",
                    tone: "amber" as const,
                  },
                  {
                    p: "P3" as PriorityLevel,
                    title: "P3 — Pelengkap",
                    tone: "sky" as const,
                  },
                ] as const
              ).map(({ p, title, tone }) => {
                const st = byPriority[p];
                return (
                  <PixelProgressBar
                    key={p}
                    value={st.completed}
                    max={st.total}
                    label={`${title} (${st.pct}%)`}
                    tone={tone}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="border border-[#5C4033]/25 bg-[#FFFDF9] rpg-surface p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[9px] text-[#D97724]">
                    HITUNG MUNDUR UTBK
                  </span>
                  <Calendar className="h-4 w-4 shrink-0 text-[#D97724]" />
                </div>
                <p className="text-2xl font-bold tabular-nums leading-tight">
                  {countdown.daysRemaining !== null && countdown.daysRemaining >= 0
                    ? `H-${countdown.daysRemaining}`
                    : countdown.badgeText}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label
                    htmlFor="dashboard-target-date"
                    className="text-xs font-semibold text-[#6e4e37]"
                  >
                    Target:
                  </label>
                  <input
                    id="dashboard-target-date"
                    type="date"
                    value={state.targetDate}
                    onChange={(e) => {
                      if (e.target.value) {
                        setTargetDate(e.target.value);
                        pushToast("Tanggal target UTBK diperbarui!", "success");
                      }
                    }}
                    className="pixel-input min-h-[38px] px-2.5 py-1 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="border border-[#5C4033]/25 bg-[#FFFDF9] rpg-surface p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-pixel text-[9px] text-[#3A7D44]">
                    TPS VS LITERASI
                  </span>
                  <Layers className="h-4 w-4 shrink-0 text-[#3A7D44]" />
                </div>
                <div className="space-y-2 pt-0.5">
                  <PixelProgressBar
                    value={byCluster.TPS.completed}
                    max={byCluster.TPS.total}
                    label={`TPS (${byCluster.TPS.pct}%)`}
                    tone="amber"
                  />
                  <PixelProgressBar
                    value={byCluster.LBM.completed}
                    max={byCluster.LBM.total}
                    label={`Literasi (${byCluster.LBM.pct}%)`}
                    tone="sky"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Unified Export Modal (JPG / PNG + JSON + Demo Seed) */}
      <UtbkProgressExportModal
        open={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        weightedMode={state.weightedMode}
        countdownLabel={countdown.badgeText}
        totalStats={totalStats}
        byCluster={byCluster}
        byPriority={byPriority}
        bySection={bySection}
        onExportJson={exportJsonString}
        onImportJson={importJsonData}
        onResetProgress={resetAllProgress}
      />

      {/* Modal: Tentang & Legenda Prioritas */}
      <PixelModal
        open={aboutModalOpen}
        onClose={() => setAboutModalOpen(false)}
        title="TENTANG UTBK 2027 & LEGENDA PRIORITAS"
        footer={
          <PixelButton
            type="button"
            variant="primary"
            size="sm"
            onClick={() => setAboutModalOpen(false)}
          >
            MENGERTI
          </PixelButton>
        }
      >
        <div className="space-y-3 text-xs leading-relaxed">
          <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-3">
            <p className="font-bold">Struktur Resmi UTBK-SNBT 2027:</p>
            <p className="mt-1">
              Total <strong>7 Subtes • 160 Soal • 195 Menit</strong>: Kelompok 1{" "}
              <strong>TPS (90 Soal: PU 30, PPU 20, PBM 20, PK 20)</strong> dan Kelompok 2{" "}
              <strong>Literasi (70 Soal: Literasi Ilmu Pengetahuan 30, LBE 20, PM 20)</strong>.
            </p>
            <p className="mt-1 text-[11px] text-[#6e4e37]">
              Catatan: Rincian alokasi menit per subtes &amp; urutan prioritas P1–P3 bersifat estimasi/rekomendasi belajar pihak ketiga, bukan ketetapan resmi SNPMB.
            </p>
            <p className="mt-1">
              Format Soal: <em>{UTBK_2026_META.formats.join(", ")}</em>.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-bold">Legenda Prioritas & Perhitungan Berbobot:</p>
            <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FFFDF9] p-2.5">
              <span className="font-pixel text-[9px] text-[#c84b31]">
                P1 (Bobot ×{PRIORITY_WEIGHTS.P1}) — FONDASI WAJIB
              </span>
              <p className="mt-1">
                Materi frekuensi tertinggi dan prasyarat lintas subtes.
              </p>
            </div>
            <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FFFDF9] p-2.5">
              <span className="font-pixel text-[9px] text-[#D97724]">
                P2 (Bobot ×{PRIORITY_WEIGHTS.P2}) — PENGUAT SKOR
              </span>
              <p className="mt-1">
                Materi pendalaman untuk menembus skor kompetitif PTN favorit.
              </p>
            </div>
            <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FFFDF9] p-2.5">
              <span className="font-pixel text-[9px] text-[#3A7D44]">
                P3 (Bobot ×{PRIORITY_WEIGHTS.P3}) — PELENGKAP
              </span>
              <p className="mt-1">
                Penunjang tata bahasa dan wawasan umum bacaan setelah P1 & P2 aman.
              </p>
            </div>
          </div>
        </div>
      </PixelModal>
    </section>
  );
}
