"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageSquarePlus, Send } from "lucide-react";
import { useThemeMode } from "@/lib/useTheme";
import { GUEST_READONLY_MESSAGE } from "@/lib/guest";
import { PixelButton, PixelModal, useToast } from "./ui/PixelUI";

type FeedbackCategory = "bug" | "fitur" | "ui" | "lainnya";

const CATEGORIES: Array<{ id: FeedbackCategory; label: string }> = [
  { id: "bug", label: "Kendala / Bug" },
  { id: "fitur", label: "Usul Fitur" },
  { id: "ui", label: "Tampilan UI" },
  { id: "lainnya", label: "Lainnya" },
];

export function FeedbackModal({
  open,
  onClose,
  initialCategory = "bug",
  isGuest = false,
}: {
  open: boolean;
  onClose: () => void;
  initialCategory?: FeedbackCategory;
  isGuest?: boolean;
}) {
  const pathname = usePathname();
  const { wallpaper } = useThemeMode();
  const { pushToast } = useToast();

  const [category, setCategory] = useState<FeedbackCategory>(initialCategory);
  const [message, setMessage] = useState("");
  const [includeContext, setIncludeContext] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (open) setCategory(initialCategory);
  }, [open, initialCategory]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    const clean = message.trim();
    if (clean.length < 5) {
      pushToast("Tulis masukan minimal 5 karakter ya.", "info");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          message: clean,
          contextRoute: includeContext ? pathname : null,
          contextTheme: includeContext ? wallpaper : null,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
      } | null;

      if (!res.ok || !json?.ok) {
        pushToast(json?.error ?? "Gagal mengirim masukan. Coba lagi nanti.", "error");
        return;
      }

      pushToast(json.message ?? "Kritik & saran terkirim!", "success");
      setMessage("");
      onClose();
    } catch {
      pushToast("Koneksi sedang terganggu. Coba kirim lagi sebentar lagi.", "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <PixelModal
      open={open}
      onClose={onClose}
      title="LAPOR KENDALA / KRITIK & SARAN (PHASE 3/5)"
      footer={
        <>
          <PixelButton
            type="button"
            variant="secondary"
            size="sm"
            disabled={sending}
            onClick={onClose}
          >
            BATAL
          </PixelButton>
          <PixelButton
            type="submit"
            form="capy-feedback-form"
            variant="moss"
            size="sm"
            loading={sending}
          >
            <Send className="h-3.5 w-3.5" />
            <span>KIRIM MASUKAN</span>
          </PixelButton>
        </>
      }
    >
      <form id="capy-feedback-form" onSubmit={handleSubmit} className="space-y-3 text-xs">
        <p className="flex items-start gap-1.5 text-[var(--ink-muted)] leading-relaxed">
          <MessageSquarePlus className="h-3.5 w-3.5 shrink-0 text-[#D97724] mt-0.5" />
          <span>
            <strong>Dev Phase 3/5</strong> — laporkan bug, kendala, atau saranmu langsung ke developer.
          </span>
        </p>

        <div className="space-y-1">
          <span className="block font-bold">Kategori</span>
          <div className="grid grid-cols-2 gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`border-2 px-2 py-1 text-left text-xs font-bold cursor-pointer ${
                  category === c.id
                    ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9]"
                    : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="feedback-message" className="block font-bold">
            Pesan ({message.trim().length}/1000)
          </label>
          <textarea
            id="feedback-message"
            rows={4}
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ceritakan bug, ide fitur, atau hal yang bisa diperbaiki..."
            className="pixel-input w-full px-2.5 py-2 text-xs"
          />
        </div>

        <label className="flex items-center gap-2 cursor-pointer text-[11px] text-[var(--ink-muted)]">
          <input
            type="checkbox"
            checked={includeContext}
            onChange={(e) => setIncludeContext(e.target.checked)}
            className="accent-[#3A7D44]"
          />
          <span>
            Sertakan halaman ({pathname}) &amp; tema ({wallpaper}) tanpa data pribadi
          </span>
        </label>
      </form>
    </PixelModal>
  );
}
