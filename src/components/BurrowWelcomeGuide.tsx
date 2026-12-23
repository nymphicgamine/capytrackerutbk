"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Flame,
  Gift,
  MapPin,
  Mic,
  Sparkles,
  Swords,
  Users,
  X,
} from "lucide-react";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";
import { PixelBadge, PixelButton } from "./ui/PixelUI";
import { playSfx } from "@/lib/sfx";

interface GuideStep {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  ctaHref: string;
  ctaLabel: string;
  accent: string;
  cards: Array<{
    label: string;
    detail: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: string;
  }>;
}

const GUIDE_STEPS: GuideStep[] = [
  {
    id: "burrow",
    tag: "LANGKAH 1 / 4",
    title: "SELAMAT DATANG DI THE BURROW",
    subtitle: "Markas belajar utamamu. Semua fitur ada di dalam ruangan ini atau menu kiri.",
    ctaHref: "/",
    ctaLabel: "Jelajahi Kabin",
    accent: "#D97724",
    cards: [
      {
        label: "Jalan & Klik Ikon",
        detail: "Klik lantai atau pakai WASD/Panah. Klik pin di kabin untuk lompat ke fitur.",
        icon: Compass,
        tone: "bg-[#f8e4be] border-[#c49a5c]/70 text-[#4a2e16]",
      },
      {
        label: "Teman & Cabin Chat",
        detail: "Tambah teman lewat Friend Code. Chat reset tiap 48 jam, dukung reaksi & favorit.",
        icon: Users,
        tone: "bg-[#d9ebf5] border-[#5f92b0]/60 text-[#1a3e54]",
      },
      {
        label: "Kenyamanan UI",
        detail: "Ganti 5 tema backdrop pixel, Mode Fokus, atau efek suara dari kanan atas.",
        icon: Sparkles,
        tone: "bg-[#dcefdc] border-[#5f9667]/60 text-[#1e4624]",
      },
    ],
  },
  {
    id: "map",
    tag: "LANGKAH 2 / 4",
    title: "PETA BELAJAR & 153 MATERI",
    subtitle: "Fokus pada UTBK-SNBT 2027 (7 subtes • 160 soal • 195 menit) tanpa bingung urutan.",
    ctaHref: "/study-map",
    ctaLabel: "Buka Peta Belajar",
    accent: "#3A7D44",
    cards: [
      {
        label: "Acuan Resmi 2027",
        detail: "Cek TPS vs Literasi (termasuk Literasi Ilmu Pengetahuan 30 soal) & jadwal SNPMB.",
        icon: MapPin,
        tone: "bg-[#dcefdc] border-[#5f9667]/60 text-[#1e4624]",
      },
      {
        label: "Mulai dari P1",
        detail: "Tandai progres 153 submateri Bagian A–H, beri rating 1–5 bintang & jadwal review.",
        icon: BookOpen,
        tone: "bg-[#f8e4be] border-[#c49a5c]/70 text-[#4a2e16]",
      },
      {
        label: "Pecah 5 Menit",
        detail: "Kalau materi terasa berat, klik Pecah 5 Menit agar diurai jadi 3 langkah kecil.",
        icon: Sparkles,
        tone: "bg-[#d9ebf5] border-[#5f92b0]/60 text-[#1a3e54]",
      },
    ],
  },
  {
    id: "practice",
    tag: "LANGKAH 3 / 4",
    title: "LATIHAN CBT & LEARN WITH MAPU",
    subtitle: "Ubah catatanmu jadi latihan soal dan uji pemahaman langsung bareng Mapu.",
    ctaHref: "/question-bank",
    ctaLabel: "Coba Bank Soal",
    accent: "#4a7c9b",
    cards: [
      {
        label: "Bank Soal & CBT",
        detail: "Unggah PDF, gambar, atau catatan untuk bikin soal pilihan ganda & simulasi berwaktu.",
        icon: Swords,
        tone: "bg-[#d9ebf5] border-[#5f92b0]/60 text-[#1a3e54]",
      },
      {
        label: "Learn with Mapu",
        detail: "Jelaskan materi lewat teks atau suara realtime. Mapu menilai rubrik konsep 0–100.",
        icon: Mic,
        tone: "bg-[#f8e4be] border-[#c49a5c]/70 text-[#4a2e16]",
      },
      {
        label: "Analitik & Jadwal",
        detail: "Catat skor tryout, cek jenis salah, dan geser jadwal 7 hari saat butuh istirahat.",
        icon: MapPin,
        tone: "bg-[#dcefdc] border-[#5f9667]/60 text-[#1e4624]",
      },
    ],
  },
  {
    id: "habits",
    tag: "LANGKAH 4 / 4",
    title: "KEBIASAAN, STREAK & TOKO CAPY",
    subtitle: "Kunci konsistensi tiap hari dengan sesi kecil agar tidak mudah burnout.",
    ctaHref: "/habits",
    ctaLabel: "Mulai Kebiasaan",
    accent: "#c84b31",
    cards: [
      {
        label: "4 Kebiasaan Harian",
        detail: "Timer fokus (ada opsi 5m), bacaan LBE, 42+ Flashcard KBBI, & pemanasan logika.",
        icon: Flame,
        tone: "bg-[#fad8d0] border-[#c46b57]/60 text-[#6b2011]",
      },
      {
        label: "XP, Koin & Blind Box",
        detail: "Tuntaskan sesi untuk kumpulkan koin CP, lalu beli item atau buka Blind Box.",
        icon: Gift,
        tone: "bg-[#f8e4be] border-[#c49a5c]/70 text-[#4a2e16]",
      },
      {
        label: "Capybara 5-Slot",
        detail: "Padukan topi, baju, properti, wajah/aura & warna bulu — otomatis sinkron di kabin.",
        icon: Sparkles,
        tone: "bg-[#dcefdc] border-[#5f9667]/60 text-[#1e4624]",
      },
    ],
  },
];

export function BurrowWelcomeGuide({
  userId,
  open,
  onClose,
  fur,
  head,
  outfit,
  prop,
  face,
}: {
  userId: string;
  open: boolean;
  onClose: () => void;
  fur?: string | null;
  head?: string | null;
  outfit?: string | null;
  prop?: string | null;
  face?: string | null;
}) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (open) setStepIdx(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight") {
        setStepIdx((prev) => Math.min(GUIDE_STEPS.length - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        setStepIdx((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const step = GUIDE_STEPS[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === GUIDE_STEPS.length - 1;

  function markSeenAndClose() {
    try {
      window.localStorage.setItem(`capytracker_guide_seen_v1:${userId || "guest"}`, "1");
    } catch {
      // Ignore storage errors
    }
    playSfx("success");
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Cepat CAPYTRACKER"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#1e1008]/70 p-3 sm:items-center sm:p-5"
      onClick={markSeenAndClose}
    >
      <div
        className="pixel-box rpg-appear my-auto w-full max-w-2xl overflow-hidden p-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Visual Banner */}
        <div
          className="relative flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#3B2314] px-4 py-4 sm:px-6 text-[#FFFDF9]"
          style={{ backgroundColor: step.accent }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="shrink-0 border-2 border-[#3B2314] bg-[#FAF3E6] p-1.5 shadow-[0_2px_0_0_#3B2314]">
              <PixelCapybaraSprite
                className="h-12 w-12 sm:h-14 sm:w-14"
                fur={fur}
                accessory={head}
                outfit={outfit}
                prop={prop}
                face={face}
              />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="border border-[#3B2314] bg-[#2D1B10] px-1.5 py-0.5 font-pixel text-[8px] text-[#E9A825]">
                  {step.tag}
                </span>
                <PixelBadge tone="wood">PANDUAN CEPAT</PixelBadge>
              </div>
              <h2 className="font-pixel text-[11px] sm:text-xs leading-snug">
                {step.title}
              </h2>
              <p className="text-xs text-[#FFFDF9]/90 leading-snug">
                {step.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={markSeenAndClose}
            aria-label="Tutup panduan"
            className="shrink-0 self-start border-2 border-[#3B2314] bg-[#FAF3E6] p-1 text-[#2D1B10] hover:bg-[#ffd166] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Visual Step Content */}
        <div className="p-4 sm:p-6 space-y-4">
          {/* Interactive Step Progress Dots */}
          <div className="flex items-center gap-2" role="tablist" aria-label="Tahap panduan">
            {GUIDE_STEPS.map((s, idx) => {
              const active = idx === stepIdx;
              const passed = idx < stepIdx;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Langkah ${idx + 1}: ${s.title}`}
                  onClick={() => {
                    playSfx("nav");
                    setStepIdx(idx);
                  }}
                  className={`h-2.5 flex-1 border border-[#3B2314] cursor-pointer transition-all ${
                    active
                      ? "bg-[#D97724]"
                      : passed
                        ? "bg-[#3A7D44]"
                        : "bg-[#ead7b5] hover:bg-[#d4be98]"
                  }`}
                />
              );
            })}
          </div>

          {/* 3 Visual Feature Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {step.cards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rpg-subcard flex flex-col gap-2 border border-[#5C4033]/40 bg-[#FAF3E6] p-3.5"
                >
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center border ${card.tone}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="text-xs font-bold text-[var(--ink-primary)]">
                    {card.label}
                  </h3>
                  <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                    {card.detail}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Quick Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#5C4033]/18 pt-3.5">
            <div className="flex items-center gap-2">
              <PixelButton
                type="button"
                variant="secondary"
                size="sm"
                disabled={isFirst}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Sebelumnya</span>
              </PixelButton>

              {!isFirst && (
                <Link
                  href={step.ctaHref}
                  onClick={markSeenAndClose}
                  className="text-xs font-bold text-[#D97724] underline underline-offset-2 hover:text-[#8c583a]"
                >
                  {step.ctaLabel}
                </Link>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!isLast ? (
                <>
                  <button
                    type="button"
                    onClick={markSeenAndClose}
                    className="text-xs font-semibold text-[var(--ink-muted)] hover:underline cursor-pointer"
                  >
                    Lewati
                  </button>
                  <PixelButton
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setStepIdx((i) => Math.min(GUIDE_STEPS.length - 1, i + 1))}
                  >
                    <span>Lanjut</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </PixelButton>
                </>
              ) : (
                <PixelButton
                  type="button"
                  variant="moss"
                  size="sm"
                  onClick={markSeenAndClose}
                >
                  <span>Mulai Belajar!</span>
                  <Sparkles className="h-3.5 w-3.5" />
                </PixelButton>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
