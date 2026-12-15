"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, Download, FileJson, Moon, RotateCcw, Sparkles, Sun, Upload } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { UTBK_SECTIONS, type ClusterCode, type PriorityLevel, type SectionCode } from "@/data/utbk2026Data";
import { PixelButton, PixelModal, useToast } from "./ui/PixelUI";

type CardThemeId = "burrow" | "itb" | "ui" | "ugm";
type AspectId = "4:5" | "9:16";

const CARD_THEMES: Record<
  CardThemeId,
  {
    label: string;
    headerBg: string;
    headerAccent: string;
    primary: string;
    secondary: string;
    badgeText: string;
  }
> = {
  burrow: {
    label: "Capy Burrow",
    headerBg: "#2D1B10",
    headerAccent: "#E9A825",
    primary: "#3A7D44",
    secondary: "#D97724",
    badgeText: "CAPY BURROW EDITION",
  },
  itb: {
    label: "Pixel ITB",
    headerBg: "#16325B",
    headerAccent: "#F7C948",
    primary: "#2E77D0",
    secondary: "#1E4E8C",
    badgeText: "TARGET GANESHA • ITB",
  },
  ui: {
    label: "Pixel UI",
    headerBg: "#2B2118",
    headerAccent: "#F2C12E",
    primary: "#D99B00",
    secondary: "#5C4033",
    badgeText: "JAKET KUNING • UI",
  },
  ugm: {
    label: "Pixel UGM",
    headerBg: "#1B3B2B",
    headerAccent: "#E9A825",
    primary: "#3A7D44",
    secondary: "#8C583A",
    badgeText: "BULAKSUMUR • UGM",
  },
};

interface ProgressStat {
  completed: number;
  inProgress: number;
  total: number;
  pct: number;
}

export interface UtbkProgressExportModalProps {
  open: boolean;
  onClose: () => void;
  userId?: string;
  weightedMode: boolean;
  countdownLabel: string;
  totalStats: ProgressStat;
  byCluster: Record<ClusterCode, ProgressStat>;
  byPriority: Record<PriorityLevel, ProgressStat>;
  bySection: Record<SectionCode, ProgressStat>;
  onExportJson: () => string;
  onImportJson: (raw: string) => { ok: boolean; error?: string };
  onResetProgress: () => void;
  onSeedDemo?: () => void;
}

export function UtbkProgressExportModal({
  open,
  onClose,
  userId = "guest",
  weightedMode,
  countdownLabel,
  totalStats,
  byCluster,
  byPriority,
  bySection,
  onExportJson,
  onImportJson,
  onResetProgress,
  onSeedDemo,
}: UtbkProgressExportModalProps) {
  const router = useRouter();
  const { pushToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [darkCard, setDarkCard] = useState(false);
  const [cardTheme, setCardTheme] = useState<CardThemeId>("burrow");
  const [aspect, setAspect] = useState<AspectId>("4:5");
  const [jsonOpen, setJsonOpen] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = 900;
    const height = aspect === "9:16" ? 1600 : 1125;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const themePalette = CARD_THEMES[cardTheme];
    const bg = darkCard ? "#1B1512" : "#FBF6EC";
    const cardBg = darkCard ? "#271D17" : "#FFFDF9";
    const subBg = darkCard ? "#211813" : "#FAF3E6";
    const ink = darkCard ? "#FBF6EC" : "#2D1B10";
    const muted = darkCard ? "#D9C2A3" : "#6E4E37";
    const border = darkCard ? "#8C583A" : "#3B2314";

    // Background + pixel dots
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = darkCard ? "rgba(255,255,255,0.06)" : "rgba(59,35,20,0.08)";
    for (let y = 18; y < height; y += 24) {
      for (let x = 18; x < width; x += 24) {
        ctx.fillRect(x, y, 3, 3);
      }
    }

    const pad = 40;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;

    // Outer card shadow + box
    ctx.fillStyle = border;
    ctx.fillRect(pad + 6, pad + 6, cardW, cardH);
    ctx.fillStyle = cardBg;
    ctx.fillRect(pad, pad, cardW, cardH);
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(pad, pad, cardW, cardH);

    // Header strip
    ctx.fillStyle = themePalette.headerBg;
    ctx.fillRect(pad, pad, cardW, 102);
    ctx.fillStyle = themePalette.headerAccent;
    ctx.font = "bold 24px 'Courier New', monospace";
    ctx.fillText(`CAPYTRACKER • ${themePalette.badgeText}`, pad + 28, pad + 44);
    ctx.fillStyle = "#FAF3E6";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(
      `UTBK-SNBT 2026 (${weightedMode ? "Mode Berbobot" : "Mode Standar"}) • ${countdownLabel}`,
      pad + 28,
      pad + 78
    );

    // 3 Summary Tiles: Total, TPS, LBM
    const tileY = pad + 128;
    const gap = 18;
    const tileW = Math.floor((cardW - 56 - gap * 2) / 3);
    const tiles = [
      {
        label: "TOTAL PROGRES",
        pct: totalStats.pct,
        sub: `${totalStats.completed}/${totalStats.total} submateri`,
        color: themePalette.primary,
      },
      {
        label: "KELOMPOK 1: TPS",
        pct: byCluster.TPS.pct,
        sub: `${byCluster.TPS.completed}/${byCluster.TPS.total} (90 Soal)`,
        color: themePalette.secondary,
      },
      {
        label: "KELOMPOK 2: LBM",
        pct: byCluster.LBM.pct,
        sub: `${byCluster.LBM.completed}/${byCluster.LBM.total} (70 Soal)`,
        color: "#4A7C9B",
      },
    ];

    tiles.forEach((tile, idx) => {
      const tx = pad + 28 + idx * (tileW + gap);
      ctx.fillStyle = subBg;
      ctx.fillRect(tx, tileY, tileW, 118);
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(tx, tileY, tileW, 118);

      ctx.fillStyle = tile.color;
      ctx.font = "bold 13px 'Courier New', monospace";
      ctx.fillText(tile.label, tx + 16, tileY + 28);

      ctx.fillStyle = ink;
      ctx.font = "bold 36px 'Courier New', monospace";
      ctx.fillText(`${tile.pct}%`, tx + 16, tileY + 74);

      ctx.fillStyle = muted;
      ctx.font = "600 13px sans-serif";
      ctx.fillText(tile.sub, tx + 16, tileY + 100);
    });

    // Priority Summary Pill Row
    const prioY = tileY + 142;
    ctx.fillStyle = subBg;
    ctx.fillRect(pad + 28, prioY, cardW - 56, 58);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(pad + 28, prioY, cardW - 56, 58);

    const prios: PriorityLevel[] = ["P1", "P2", "P3"];
    prios.forEach((p, idx) => {
      const px = pad + 48 + idx * 255;
      const st = byPriority[p];
      ctx.fillStyle = p === "P1" ? "#C84B31" : p === "P2" ? themePalette.secondary : themePalette.primary;
      ctx.font = "bold 16px 'Courier New', monospace";
      ctx.fillText(`${p}: ${st.pct}% (${st.completed}/${st.total})`, px, prioY + 35);
    });

    // Bagian A-H Progress Bars
    const secStartY = prioY + 94;
    const rowStep = aspect === "9:16" ? 105 : 72;
    ctx.fillStyle = ink;
    ctx.font = "bold 18px 'Courier New', monospace";
    ctx.fillText("PETA PENGUASAAN BAGIAN A–H", pad + 28, secStartY);

    UTBK_SECTIONS.forEach((sec, idx) => {
      const ry = secStartY + 30 + idx * rowStep;
      const st = bySection[sec.code];
      const titleShort = sec.title.replace(`Bagian ${sec.code}: `, "").slice(0, 38);

      ctx.fillStyle = ink;
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(`Bagian ${sec.code}: ${titleShort}`, pad + 28, ry + 18);

      ctx.fillStyle = muted;
      ctx.font = "bold 14px 'Courier New', monospace";
      ctx.fillText(`${st.pct}% (${st.completed}/${st.total})`, pad + cardW - 170, ry + 18);

      const barX = pad + 28;
      const barY = ry + 28;
      const barW = cardW - 56;
      const barH = aspect === "9:16" ? 28 : 22;
      ctx.fillStyle = darkCard ? "#1C120C" : "#EAD7B5";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(barX, barY, barW, barH);

      const fillW = Math.round((Math.min(100, Math.max(0, st.pct)) / 100) * (barW - 4));
      ctx.fillStyle = st.pct >= 75 ? themePalette.primary : themePalette.secondary;
      ctx.fillRect(barX + 2, barY + 2, fillW, barH - 4);
    });

    // Footer
    ctx.fillStyle = muted;
    ctx.font = "bold 13px 'Courier New', monospace";
    ctx.fillText(
      `CAPYTRACKER (${aspect}) • DIEKSPOR ${new Date().toISOString().slice(0, 10)}`,
      pad + 28,
      pad + cardH - 22
    );
  }, [open, darkCard, cardTheme, aspect, weightedMode, countdownLabel, totalStats, byCluster, byPriority, bySection]);

  function downloadImage(format: "png" | "jpeg") {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ext = format === "jpeg" ? "jpg" : "png";
    const mime = format === "jpeg" ? "image/jpeg" : "image/png";
    const link = document.createElement("a");
    link.download = `capytracker-progres-utbk2026-${new Date().toISOString().slice(0, 10)}.${ext}`;
    link.href = canvas.toDataURL(mime, 0.92);
    link.click();
    pushToast(`Kartu progres berhasil diunduh (${ext.toUpperCase()})!`, "success");
  }

  function handleExportJson() {
    const json = onExportJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `capytracker-utbk2026-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast("Cadangan progres JSON berhasil diunduh!", "success");
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      const res = onImportJson(content);
      if (res.ok) {
        pushToast("Data JSON berhasil dipulihkan!", "success");
      } else {
        pushToast(res.error ?? "Gagal membaca file JSON.", "error");
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsText(file);
  }

  async function handleSeedDemo() {
    setSeedingDemo(true);
    try {
      onSeedDemo?.();
      try {
        window.localStorage.setItem(
          `capytracker_kbbi_v1:${userId || "guest"}`,
          JSON.stringify({
            "kbbi-analisis": { hafal: true, note: "Akhiran -sis bukan -sa" },
            "kbbi-risiko": { hafal: true, note: "Pakai i bukan e" },
            "kbbi-sekadar": { hafal: true, note: "Bukan sekedar" },
          })
        );
      } catch {
        // Ignore localStorage quota
      }

      if (userId && userId !== "guest") {
        try {
          const supabase = createSupabaseBrowserClient();
          const todayIso = new Date().toISOString().slice(0, 10);
          await supabase
            .from("user_vocabulary")
            .insert([
              { user_id: userId, word: "mitigate", meaning: "mengurangi / meredakan dampak", mastered: true },
              { user_id: userId, word: "diminishing returns", meaning: "hasil yang makin menurun", mastered: false },
            ]);
          const { data: prog } = await supabase
            .from("user_progression")
            .select("streak")
            .eq("user_id", userId)
            .maybeSingle<{ streak: number }>();
          if (!prog || prog.streak < 7) {
            await supabase
              .from("user_progression")
              .update({ streak: 7, last_study_date: todayIso })
              .eq("user_id", userId);
          }
          router.refresh();
        } catch {
          // Graceful fallback
        }
      }
      pushToast(
        "Data Contoh Demo terisi! 12 P1, 3 Tryout, Kosakata LBE, Catatan KBBI & Streak 7 Hari!",
        "success"
      );
    } finally {
      setSeedingDemo(false);
    }
  }

  function handleConfirmReset() {
    onResetProgress();
    setConfirmReset(false);
    onClose();
    pushToast("Progres belajar dikembalikan ke pengaturan awal.", "info");
  }

  return (
    <PixelModal
      open={open}
      onClose={() => {
        setConfirmReset(false);
        onClose();
      }}
      title="UNDUH PROGRES BELAJAR"
      footer={
        <PixelButton
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            setConfirmReset(false);
            onClose();
          }}
        >
          TUTUP
        </PixelButton>
      }
    >
      <div className="max-h-[72vh] space-y-4 overflow-y-auto pr-1">
        {/* Visual Card Preview & Image Download */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#6e4e37]">
              Tema Kartu &amp; Rasio (PNG / JPG)
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(["4:5", "9:16"] as AspectId[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setAspect(r)}
                  className={`border px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                    aspect === r
                      ? "border-[#3B2314] bg-[#2D1B10] text-[#E9A825]"
                      : "border-[#5C4033]/50 bg-[#FAF3E6] rpg-subcard"
                  }`}
                >
                  {r}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setDarkCard((v) => !v)}
                className="inline-flex items-center gap-1 border border-[#5C4033]/50 bg-[#FAF3E6] rpg-subcard px-2 py-0.5 text-[11px] font-bold cursor-pointer"
              >
                {darkCard ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
                <span>{darkCard ? "Terang" : "Gelap"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(CARD_THEMES) as CardThemeId[]).map((tid) => {
              const t = CARD_THEMES[tid];
              const active = cardTheme === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setCardTheme(tid)}
                  className={`inline-flex items-center gap-1.5 border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                    active
                      ? "border-[#D97724] bg-[#D97724] text-[#FFFDF9]"
                      : "border-[#5C4033]/50 bg-[#FAF3E6] rpg-subcard"
                  }`}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 border border-[#3B2314]"
                    style={{ backgroundColor: t.headerBg }}
                  />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-center border border-[#5C4033]/50 bg-[#2D1B10] p-2">
            <canvas
              ref={canvasRef}
              className="max-h-[260px] w-auto object-contain"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <PixelButton
              type="button"
              variant="moss"
              size="sm"
              onClick={() => downloadImage("png")}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh PNG</span>
            </PixelButton>
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => downloadImage("jpeg")}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh JPG</span>
            </PixelButton>
            {onSeedDemo && (
              <PixelButton
                type="button"
                variant="primary"
                size="sm"
                loading={seedingDemo}
                onClick={() => void handleSeedDemo()}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Isi Data Contoh (Demo)</span>
              </PixelButton>
            )}
          </div>
        </div>

        {/* Collapsible JSON Backup & Restore */}
        <div className="border-t border-[#5C4033]/35 pt-3 space-y-2">
          <button
            type="button"
            onClick={() => setJsonOpen((o) => !o)}
            aria-expanded={jsonOpen}
            className="flex w-full items-center justify-between text-xs font-bold text-[#6e4e37] cursor-pointer hover:text-[#2D1B10]"
          >
            <span className="inline-flex items-center gap-1.5">
              <FileJson className="h-3.5 w-3.5" />
              <span>Cadangan Data JSON (Backup / Restore)</span>
            </span>
            {jsonOpen ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>

          {jsonOpen && (
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <PixelButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleExportJson}
                >
                  <FileJson className="h-3.5 w-3.5" />
                  <span>Ekspor JSON</span>
                </PixelButton>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <PixelButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Impor JSON</span>
                </PixelButton>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[#c84b31] underline cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset Progres</span>
                  </button>
                ) : null}
              </div>

              {confirmReset && (
                <div className="border border-[#c84b31]/60 bg-[#fde8e3] p-3 text-xs text-[#5e1b0d] space-y-2">
                  <p className="font-semibold">
                    Kembalikan seluruh checklist ke kondisi awal? Pastikan kamu sudah ekspor JSON jika perlu.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <PixelButton
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={handleConfirmReset}
                    >
                      Ya, Reset Sekarang
                    </PixelButton>
                    <PixelButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmReset(false)}
                    >
                      Batal
                    </PixelButton>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </PixelModal>
  );
}
