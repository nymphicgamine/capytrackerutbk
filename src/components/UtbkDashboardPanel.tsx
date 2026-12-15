"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Download,
  HelpCircle,
  Layers,
  Scale,
  Sparkles,
  Target,
} from "lucide-react";
import {
  PRIORITY_WEIGHTS,
  UTBK_2026_META,
  UTBK_CLUSTERS,
  type PriorityLevel,
} from "@/data/utbk2026Data";
import { formatUtbkCountdown } from "@/lib/types";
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
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  const {
    state,
    analytics,
    updateSubmateri,
    setWeightedMode,
    setTargetDate,
    resetAllProgress,
    importJsonData,
    exportJsonString,
  } = useUtbkTrackerStore(userId, profileTargetDate);

  const countdown = formatUtbkCountdown(state.targetDate, dailyStudyMins);
  const { totalStats, byCluster, bySection, byPriority, nextP1, reviewQueue } =
    analytics;

  return (
    <section className="pixel-box rpg-appear min-w-0 p-3 space-y-2.5">
      {/* Top Header + Mode Toggle + Single Export Modal Trigger */}
      <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-[#5C4033]/35 pb-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-pixel text-xs sm:text-sm text-[#D97724]">
              PETA BELAJAR UTBK-SNBT 2027
            </h2>
            <PixelBadge tone="amber">
              {UTBK_2026_META.totalQuestions} SOAL • {UTBK_2026_META.totalMinutes} MENIT
            </PixelBadge>
          </div>
          <p className="text-xs sm:text-sm text-[#6e4e37]">
            Ringkasan progres TPS vs Literasi (160 soal • 195 menit), langkah belajar berikutnya, jadwal SNBT 2027, dan peta Bagian A–H.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Mode perhitungan progres"
            className="inline-flex border border-[#5C4033]/50 bg-[#FAF3E6] rpg-subcard p-0.5"
          >
            <button
              type="button"
              onClick={() => setWeightedMode(false)}
              className={`whitespace-nowrap px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                !state.weightedMode
                  ? "bg-[#2D1B10] text-[#E9A825]"
                  : "text-[#2D1B10] hover:bg-[#FFFDF9]/60"
              }`}
            >
              Standar
            </button>
            <button
              type="button"
              onClick={() => setWeightedMode(true)}
              className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                state.weightedMode
                  ? "bg-[#D97724] text-[#FFFDF9]"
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
            <span>Unduh Progres Belajar</span>
          </PixelButton>

          <button
            type="button"
            onClick={() => setAboutModalOpen(true)}
            aria-label="Tentang UTBK 2027 dan Legenda Prioritas"
            title="Tentang & Legenda Prioritas"
            className="inline-flex items-center gap-1 border border-[#5C4033]/50 bg-[#FAF3E6] rpg-subcard px-2.5 py-1.5 text-xs font-bold text-[#6e4e37] hover:text-[#2D1B10] cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Legenda</span>
          </button>
        </div>
      </div>

      {/* Hero Step: Lanjutkan Belajar — Satu Langkah Berikutnya */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-7 border border-[#5C4033]/50 bg-[#2D1B10] p-3 sm:p-4 text-[#FFFDF9] flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-pixel text-[10px] text-[#E9A825]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>LANJUTKAN BELAJAR — SATU LANGKAH BERIKUTNYA</span>
              </span>
              {reviewQueue.length > 0 && (
                <Link
                  href="/materials?review=1"
                  className="whitespace-nowrap shrink-0 border border-[#E9A825]/60 bg-[#3B2314] px-2 py-0.5 text-[11px] font-bold text-[#E9A825] hover:bg-[#4e301d]"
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
                  {nextP1.subtests.map((st) => (
                    <PixelBadge key={st} tone="wood">
                      {st}
                    </PixelBadge>
                  ))}
                </div>
                <p className="pt-1 text-xs text-[#e8d6bc]">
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
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c7e6cb] underline hover:text-[#FFFDF9] cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Tandai Selesai</span>
              </button>
            </div>
          )}
        </div>

        {/* Progres per Prioritas (P1 / P2 / P3) */}
        <div className="rpg-subcard lg:col-span-5 border border-[#5C4033]/50 bg-[#FAF3E6] p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-pixel text-[10px]">PROGRES PER PRIORITAS</h3>
            <span className="whitespace-nowrap shrink-0 text-[11px] font-semibold text-[#6e4e37]">
              {state.weightedMode ? "Berbobot" : "Standar"}
            </span>
          </div>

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
      </div>

      {/* Overview Stats: Total + TPS + LBM + Countdown (Responsive 2-col, never cramped 4-col) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rpg-subcard min-w-0 border border-[#5C4033]/50 bg-[#FAF3E6] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[10px] text-[#3A7D44]">
              TOTAL PROGRES
            </span>
            <Target className="h-4 w-4 shrink-0 text-[#3A7D44]" />
          </div>
          <p className="font-retro text-4xl font-bold leading-none">
            {totalStats.pct}%
          </p>
          <p className="text-xs text-[#6e4e37]">
            {totalStats.completed} selesai • {totalStats.inProgress} sedang dari{" "}
            {totalStats.total} submateri
          </p>
          <PixelProgressBar
            value={Math.round(totalStats.pct)}
            max={100}
            tone="moss"
          />
        </div>

        <div className="rpg-subcard min-w-0 border border-[#5C4033]/50 bg-[#FAF3E6] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[10px] text-[#D97724]">
              HITUNG MUNDUR UTBK
            </span>
            <Calendar className="h-4 w-4 shrink-0 text-[#D97724]" />
          </div>
          <p className="font-retro text-3xl font-bold leading-none">
            {countdown.daysRemaining !== null && countdown.daysRemaining >= 0
              ? `H-${countdown.daysRemaining}`
              : countdown.badgeText}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <label
              htmlFor="dashboard-target-date"
              className="text-[11px] font-bold text-[#6e4e37]"
            >
              Target Ujian:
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
              className="pixel-input px-2.5 py-1 text-xs font-bold"
            />
          </div>
        </div>

        <div className="rpg-subcard min-w-0 border border-[#5C4033]/50 bg-[#FAF3E6] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[10px] text-[#D97724]">
              KELOMPOK 1: TPS
            </span>
            <Layers className="h-4 w-4 shrink-0 text-[#D97724]" />
          </div>
          <p className="font-retro text-4xl font-bold leading-none">
            {byCluster.TPS.pct}%
          </p>
          <p className="text-xs text-[#6e4e37]">
            {UTBK_CLUSTERS.TPS.description} • {byCluster.TPS.completed}/
            {byCluster.TPS.total}
          </p>
          <PixelProgressBar
            value={Math.round(byCluster.TPS.pct)}
            max={100}
            tone="amber"
          />
        </div>

        <div className="rpg-subcard min-w-0 border border-[#5C4033]/50 bg-[#FAF3E6] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[10px] text-[#3A7D44]">
              KELOMPOK 2: LITERASI
            </span>
            <Layers className="h-4 w-4 shrink-0 text-[#3A7D44]" />
          </div>
          <p className="font-retro text-4xl font-bold leading-none">
            {byCluster.LBM.pct}%
          </p>
          <p className="text-xs text-[#6e4e37]">
            {UTBK_CLUSTERS.LBM.description} • {byCluster.LBM.completed}/
            {byCluster.LBM.total}
          </p>
          <PixelProgressBar
            value={Math.round(byCluster.LBM.pct)}
            max={100}
            tone="sky"
          />
        </div>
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
