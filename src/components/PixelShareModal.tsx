"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, Moon, Sun } from "lucide-react";
import { PixelButton, PixelModal } from "./ui/PixelUI";

type ShareThemeId = "burrow" | "itb" | "ui" | "ugm";
type ShareRatio = "4:5" | "9:16";

interface ThemePalette {
  id: ShareThemeId;
  label: string;
  tag: string;
  lightBg: string;
  lightCard: string;
  lightInk: string;
  darkBg: string;
  darkCard: string;
  darkInk: string;
  accent: string;
  secondary: string;
}

const SHARE_THEMES: ThemePalette[] = [
  {
    id: "burrow",
    label: "Capy Burrow",
    tag: "THE BURROW • UTBK 2027",
    lightBg: "#FBF6EC",
    lightCard: "#FFFDF9",
    lightInk: "#2D1B10",
    darkBg: "#1C120C",
    darkCard: "#281911",
    darkInk: "#FBF6EC",
    accent: "#D97724",
    secondary: "#3A7D44",
  },
  {
    id: "itb",
    label: "Pixel ITB",
    tag: "TARGET GANESHA • ITB",
    lightBg: "#EEF4FB",
    lightCard: "#FFFFFF",
    lightInk: "#10243E",
    darkBg: "#0D1A2B",
    darkCard: "#152842",
    darkInk: "#EAF2FC",
    accent: "#1D4ED8",
    secondary: "#E9A825",
  },
  {
    id: "ui",
    label: "Pixel UI",
    tag: "TARGET DEPOK • UI",
    lightBg: "#FEF9E7",
    lightCard: "#FFFDF7",
    lightInk: "#2B2105",
    darkBg: "#1F1908",
    darkCard: "#2E250C",
    darkInk: "#FEF9E7",
    accent: "#EAB308",
    secondary: "#3B2314",
  },
  {
    id: "ugm",
    label: "Pixel UGM",
    tag: "TARGET BULAKSUMUR • UGM",
    lightBg: "#F4F8F4",
    lightCard: "#FFFFFF",
    lightInk: "#172B1C",
    darkBg: "#111D15",
    darkCard: "#1A2C20",
    darkInk: "#EEF7F0",
    accent: "#2E7D32",
    secondary: "#E9A825",
  },
];

const FUR_COLORS: Record<string, { body: string; shadow: string; snout: string; ear: string }> = {
  classic_chestnut: { body: "#9c6639", shadow: "#84522a", snout: "#734623", ear: "#5e371b" },
  matcha_cream: { body: "#8ca870", shadow: "#728f58", snout: "#5d7845", ear: "#465e32" },
  caramel_latte: { body: "#c98b4b", shadow: "#b07437", snout: "#945f2a", ear: "#73481e" },
  mochi_snow: { body: "#e8dfd2", shadow: "#cfc2b0", snout: "#b8a894", ear: "#968572" },
  golden_utbk: { body: "#e9a825", shadow: "#cc8c14", snout: "#ad730d", ear: "#855507" },
};

function drawPixelCapy(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  unit: number,
  fur?: string | null,
  accessory?: string | null,
  outfit?: string | null
) {
  const pal = (fur && FUR_COLORS[fur]) || FUR_COLORS.classic_chestnut;
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x * unit, oy + y * unit, w * unit, h * unit);
  };

  const acc = (accessory ?? "").toLowerCase();
  const out = (outfit ?? "").toLowerCase();

  // Head accessory
  if (acc.includes("crown")) {
    px(4, 2, 7, 2, "#e9a825");
    px(4, 1, 1, 1, "#ffd166");
    px(7, 1, 1, 1, "#ffd166");
    px(10, 1, 1, 1, "#ffd166");
    px(7, 2, 1, 1, "#c84b31");
  } else if (acc.includes("beanie") || acc.includes("hat")) {
    px(4, 2, 7, 2, "#c84b31");
    px(5, 1, 5, 1, "#e0674c");
    px(7, 0, 2, 1, "#ffd166");
  } else if (acc.includes("sprout")) {
    px(7, 2, 1, 2, "#4e8b57");
    px(5, 1, 2, 1, "#6eb378");
    px(8, 1, 2, 1, "#6eb378");
  } else if (acc !== "none") {
    px(6, 1, 1, 1, "#4e8b57");
    px(7, 1, 1, 1, "#6eb378");
    px(5, 2, 3, 2, "#ff8c42");
    px(6, 2, 1, 1, "#ffd166");
  }

  // Ears & Head
  px(3, 4, 2, 2, pal.ear);
  px(10, 4, 2, 2, pal.ear);
  px(3, 5, 9, 5, pal.body);
  px(11, 6, 3, 4, pal.snout);
  px(13, 7, 1, 1, "#2a1810");
  px(11, 9, 2, 1, "#3b261c");
  if (acc.includes("glass")) {
    px(7, 6, 4, 2, "#2a1810");
    px(8, 7, 2, 1, "#93c5fd");
  } else {
    px(8, 7, 2, 1, "#2a1810");
  }
  px(8, 8, 1, 1, "#e07a5f");

  // Body
  px(2, 9, 10, 5, pal.shadow);
  px(3, 10, 8, 3, pal.body);

  // Outfit
  if (out.includes("scarf")) {
    px(4, 9, 7, 1, "#c84b31");
    px(9, 10, 2, 2, "#ffd166");
  } else if (out.includes("hoodie_moss")) {
    px(2, 10, 10, 4, "#3a7d44");
    px(4, 11, 6, 2, "#4e8b57");
  } else if (out.includes("almamater_ui")) {
    px(2, 10, 10, 4, "#f2c12e");
    px(6, 10, 2, 4, "#fffdf9");
  } else if (out.includes("almamater_itb")) {
    px(2, 10, 10, 4, "#26548c");
    px(6, 10, 2, 4, "#fffdf9");
  } else if (out.includes("jubah_prof")) {
    px(2, 10, 10, 4, "#3b2314");
    px(5, 10, 4, 4, "#d97724");
  }

  // Paws
  px(3, 14, 2, 1, "#5c3a21");
  px(9, 14, 2, 1, "#5c3a21");
}

export interface SubtestShareStat {
  code: string;
  pct: number;
}

export function PixelShareModal({
  open,
  onClose,
  studentName,
  capyName,
  streak,
  level,
  totalMinutes30d,
  habitsDoneToday,
  fur,
  accessory,
  outfit,
  subtestStats,
}: {
  open: boolean;
  onClose: () => void;
  studentName: string;
  capyName: string;
  streak: number;
  level: number;
  totalMinutes30d: number;
  habitsDoneToday: number;
  fur?: string | null;
  accessory?: string | null;
  outfit?: string | null;
  subtestStats: SubtestShareStat[];
}) {
  const [themeId, setThemeId] = useState<ShareThemeId>("burrow");
  const [darkMode, setDarkMode] = useState(false);
  const [ratio, setRatio] = useState<ShareRatio>("4:5");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeTheme =
    SHARE_THEMES.find((t) => t.id === themeId) ?? SHARE_THEMES[0];

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = ratio === "4:5" ? 800 : 720;
    const height = ratio === "4:5" ? 1000 : 1280;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const bg = darkMode ? activeTheme.darkBg : activeTheme.lightBg;
    const card = darkMode ? activeTheme.darkCard : activeTheme.lightCard;
    const ink = darkMode ? activeTheme.darkInk : activeTheme.lightInk;
    const border = darkMode ? "#8C583A" : "#3B2314";

    // Background + pixel dot grid
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = darkMode ? "rgba(255,255,255,0.06)" : "rgba(59,35,20,0.08)";
    for (let y = 16; y < height; y += 24) {
      for (let x = 16; x < width; x += 24) {
        ctx.fillRect(x, y, 3, 3);
      }
    }

    const pad = 42;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;

    // Hard pixel drop shadow + main card
    ctx.fillStyle = border;
    ctx.fillRect(pad + 8, pad + 8, cardW, cardH);
    ctx.fillStyle = card;
    ctx.fillRect(pad, pad, cardW, cardH);
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(pad, pad, cardW, cardH);

    // Top Header Banner
    ctx.fillStyle = activeTheme.accent;
    ctx.fillRect(pad, pad, cardW, 84);
    ctx.fillStyle = "#FFFDF9";
    ctx.font = "bold 26px 'Courier New', monospace";
    ctx.fillText("CAPYTRACKER", pad + 26, pad + 40);
    ctx.font = "bold 16px 'Courier New', monospace";
    ctx.fillText(activeTheme.tag, pad + 26, pad + 66);

    // Level pill
    ctx.fillStyle = "#2D1B10";
    ctx.fillRect(pad + cardW - 140, pad + 22, 114, 40);
    ctx.fillStyle = "#E9A825";
    ctx.font = "bold 20px 'Courier New', monospace";
    ctx.fillText(`LV.${level}`, pad + cardW - 118, pad + 49);

    // Capybara Showcase Box
    const heroY = pad + 112;
    const heroBoxH = ratio === "9:16" ? 260 : 210;
    ctx.fillStyle = darkMode ? "#1E120A" : "#FAF3E6";
    ctx.fillRect(pad + 26, heroY, cardW - 52, heroBoxH);
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(pad + 26, heroY, cardW - 52, heroBoxH);

    const spriteUnit = ratio === "9:16" ? 11 : 9;
    drawPixelCapy(
      ctx,
      pad + 48,
      heroY + Math.floor((heroBoxH - 16 * spriteUnit) / 2),
      spriteUnit,
      fur,
      accessory,
      outfit
    );

    const textX = pad + 48 + 16 * spriteUnit + 28;
    ctx.fillStyle = ink;
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(studentName.slice(0, 18), textX, heroY + 64);
    ctx.fillStyle = activeTheme.accent;
    ctx.font = "bold 18px 'Courier New', monospace";
    ctx.fillText(`Teman: ${capyName.slice(0, 14)}`, textX, heroY + 98);
    ctx.fillStyle = ink;
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(`Kebiasaan Hari Ini: ${habitsDoneToday}/4`, textX, heroY + 136);
    ctx.fillText(`Tema: ${activeTheme.label}`, textX, heroY + 166);

    // 3 Stat Tiles
    const statsY = heroY + heroBoxH + 28;
    const tileGap = 16;
    const tileW = Math.floor((cardW - 52 - tileGap * 2) / 3);
    const statItems = [
      { label: "RENTETAN", val: `${streak} HARI`, color: "#D97724" },
      { label: "FOKUS 30H", val: `${totalMinutes30d} MNT`, color: activeTheme.secondary },
      { label: "HARIAN", val: `${habitsDoneToday}/4`, color: "#E9A825" },
    ];
    statItems.forEach((st, idx) => {
      const tx = pad + 26 + idx * (tileW + tileGap);
      ctx.fillStyle = border;
      ctx.fillRect(tx + 4, statsY + 4, tileW, 92);
      ctx.fillStyle = darkMode ? "#1F140E" : "#FAF3E6";
      ctx.fillRect(tx, statsY, tileW, 92);
      ctx.strokeStyle = border;
      ctx.lineWidth = 3;
      ctx.strokeRect(tx, statsY, tileW, 92);

      ctx.fillStyle = st.color;
      ctx.font = "bold 14px 'Courier New', monospace";
      ctx.fillText(st.label, tx + 14, statsY + 30);
      ctx.fillStyle = ink;
      ctx.font = "bold 24px 'Courier New', monospace";
      ctx.fillText(st.val, tx + 14, statsY + 68);
    });

    // Subtest Breakdown Bars
    const subY = statsY + 126;
    ctx.fillStyle = ink;
    ctx.font = "bold 18px 'Courier New', monospace";
    ctx.fillText("PROGRES 7 SUBTES UTBK 2027", pad + 26, subY);

    const rowSpacing = ratio === "9:16" ? 64 : 48;
    subtestStats.slice(0, 7).forEach((s, idx) => {
      const ry = subY + 26 + idx * rowSpacing;
      ctx.fillStyle = ink;
      ctx.font = "bold 16px 'Courier New', monospace";
      ctx.fillText(s.code, pad + 26, ry + 18);

      const barX = pad + 96;
      const barW = cardW - 190;
      const barH = 22;
      ctx.fillStyle = darkMode ? "#1A100A" : "#EAD7B5";
      ctx.fillRect(barX, ry, barW, barH);
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.strokeRect(barX, ry, barW, barH);

      const fillW = Math.round((Math.min(100, Math.max(0, s.pct)) / 100) * (barW - 4));
      ctx.fillStyle = idx < 4 ? activeTheme.secondary : activeTheme.accent;
      ctx.fillRect(barX + 2, ry + 2, fillW, barH - 4);

      ctx.fillStyle = ink;
      ctx.font = "bold 15px 'Courier New', monospace";
      ctx.fillText(`${s.pct}%`, barX + barW + 14, ry + 17);
    });

    // Footer
    ctx.fillStyle = darkMode ? "#C7B299" : "#6E4E37";
    ctx.font = "bold 14px 'Courier New', monospace";
    ctx.fillText("CAPYTRACKER • PEJUANG UTBK-SNBT 2027", pad + 26, pad + cardH - 22);
  }, [
    open,
    activeTheme,
    darkMode,
    ratio,
    studentName,
    capyName,
    streak,
    level,
    totalMinutes30d,
    habitsDoneToday,
    fur,
    accessory,
    outfit,
    subtestStats,
  ]);

  function handleDownload() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `capytracker-${themeId}-${ratio.replace(":", "x")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  return (
    <PixelModal
      open={open}
      onClose={onClose}
      title="UNDUH PROGRES PIXEL PNG"
      footer={
        <>
          <PixelButton type="button" variant="secondary" size="sm" onClick={onClose}>
            TUTUP
          </PixelButton>
          <PixelButton type="button" variant="moss" size="sm" onClick={handleDownload}>
            <Download className="h-4 w-4" />
            UNDUH PNG
          </PixelButton>
        </>
      }
    >
      <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
        {/* Theme Picker */}
        <div>
          <p className="mb-1.5 text-xs font-bold text-[#5c3a21]">Pilih Tema Kartu</p>
          <div className="grid grid-cols-2 gap-1.5">
            {SHARE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeId(t.id)}
                className={`border-2 px-2.5 py-1.5 text-left text-xs font-bold cursor-pointer ${
                  themeId === t.id
                    ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9]"
                    : "border-[#3B2314]/40 bg-[#FAF3E6] text-[#2D1B10]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode & Aspect Ratio */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDarkMode((v) => !v)}
            className="inline-flex items-center gap-1.5 border-2 border-[#3B2314] bg-[#FAF3E6] px-2.5 py-1 text-xs font-bold text-[#2D1B10] cursor-pointer"
          >
            {darkMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            {darkMode ? "Mode Gelap" : "Mode Terang"}
          </button>
          {(["4:5", "9:16"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRatio(r)}
              className={`border-2 px-2.5 py-1 text-xs font-bold cursor-pointer ${
                ratio === r
                  ? "border-[#3B2314] bg-[#3A7D44] text-[#FFFDF9]"
                  : "border-[#3B2314]/40 bg-[#FAF3E6] text-[#2D1B10]"
              }`}
            >
              Rasio {r}
            </button>
          ))}
        </div>

        {/* Live Canvas Preview */}
        <div className="flex justify-center border-2 border-[#3B2314] bg-[#2D1B10] p-2">
          <canvas
            ref={canvasRef}
            className="max-h-[340px] w-auto object-contain pixel-art-svg"
          />
        </div>
      </div>
    </PixelModal>
  );
}
