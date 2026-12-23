"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  GUEST_READONLY_MESSAGE,
  exitGuestModeClient,
  isGuestUserId,
} from "@/lib/guest";
import {
  deriveFallbackUsername,
  getUsernameCooldownStatus,
  normalizeUsername,
  resolveProfileUsername,
  validateUsername,
} from "@/lib/username";
import { WALLPAPER_THEMES } from "@/lib/theme-config";
import { useComfortPrefs, useThemeMode } from "@/lib/useTheme";
import { useCapybaraLoadout } from "@/lib/useCapybaraLoadout";
import { useUtbkTrackerStore } from "@/lib/useUtbkTrackerStore";
import { PixelCapybaraSprite } from "@/components/PixelCapybaraSprite";
import { FeedbackModal } from "@/components/FeedbackModal";
import {
  UTBK_SUBJECTS,
  formatUtbkCountdown,
  type BurrowData,
} from "@/lib/types";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelModal,
  useToast,
} from "@/components/ui/PixelUI";

const DAILY_PRESETS = [30, 60, 90, 120, 180];

export function SettingsForm({ data }: { data: BurrowData }) {
  const router = useRouter();
  const { pushToast } = useToast();
  const { wallpaper, setWallpaper } = useThemeMode();
  const { prefs, updateComfort } = useComfortPrefs();
  const { profile, capybara, email } = data;
  const isGuest = Boolean(data.isGuest) || isGuestUserId(profile.id);
  const { loadout: capyLoadout } = useCapybaraLoadout(profile.id, {
    fur: capybara.equipped_fur ?? undefined,
    head: capybara.equipped_accessory ?? "yuzu",
    outfit: capybara.equipped_outfit ?? null,
    unlocked: capybara.unlocked_items ?? undefined,
  });
  // Countdown in AppShell reads the tracker's targetDate (not profile), so saving a new
  // target here must update the tracker too or the header keeps showing the old date.
  const { setTargetDate: setTrackerTargetDate } = useUtbkTrackerStore(
    profile.id,
    profile.target_date
  );

  const initialUsername = profile.username
    ? normalizeUsername(profile.username)
    : deriveFallbackUsername(resolveProfileUsername(profile), profile.id);
  const [username, setUsername] = useState(initialUsername);
  const [usernameUpdatedAt, setUsernameUpdatedAt] = useState<string | null>(
    profile.username_updated_at ?? null
  );
  const usernameCooldown = getUsernameCooldownStatus(usernameUpdatedAt);
  const [capybaraName, setCapybaraName] = useState(capybara.capybara_name);
  const [targetDate, setTargetDate] = useState(profile.target_date ?? "");
  const [dailyTarget, setDailyTarget] = useState<number>(
    profile.daily_study_target_mins
  );
  const liveCountdownPreview = formatUtbkCountdown(
    targetDate || null,
    dailyTarget
  );
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    profile.preferred_subjects ?? []
  );

  const [saving, setSaving] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [exportingData, setExportingData] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletingData, setDeletingData] = useState(false);

  function toggleSubject(subj: string) {
    setSelectedSubjects((prev) =>
      prev.includes(subj)
        ? prev.filter((item) => item !== subj)
        : [...prev, subj]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    const normalizedInput = normalizeUsername(username);
    const usernameChanged = normalizedInput !== initialUsername || !profile.username;

    if (usernameChanged && !usernameCooldown.locked) {
      const check = validateUsername(normalizedInput);
      if (!check.ok) {
        pushToast(check.error, "error");
        return;
      }
    }

    const clampedMins = Math.min(720, Math.max(5, Number(dailyTarget) || 60));
    const cleanCapyName = capybaraName.trim() || "Mochi";

    setSaving(true);
    try {
      if (usernameChanged && !usernameCooldown.locked) {
        const res = await fetch("/api/account/username", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: normalizedInput }),
        });
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          error?: string;
          username?: string;
          usernameUpdatedAt?: string | null;
        } | null;

        if (!res.ok || !json?.ok) {
          pushToast(json?.error ?? "Gagal memperbarui username.", "error");
          return;
        }
        if (json.username) setUsername(json.username);
        if (json.usernameUpdatedAt) setUsernameUpdatedAt(json.usernameUpdatedAt);
      }

      const supabase = createSupabaseBrowserClient();

      const [profileUpdate, capyUpdate] = await Promise.all([
        supabase
          .from("profiles")
          .update({
            target_date: targetDate || null,
            daily_study_target_mins: clampedMins,
            preferred_subjects: selectedSubjects,
            onboarding_completed: true,
          })
          .eq("id", profile.id)
          .select("id")
          .single(),
        supabase
          .from("capybara_state")
          .update({
            capybara_name: cleanCapyName,
          })
          .eq("user_id", profile.id)
          .select("user_id")
          .single(),
      ]);

      if (profileUpdate.error) {
        pushToast(profileUpdate.error.message, "error");
        return;
      }
      if (capyUpdate.error) {
        pushToast(capyUpdate.error.message, "error");
        return;
      }

      if (targetDate) setTrackerTargetDate(targetDate);
      pushToast("Profil, username & preferensi belajar tersimpan!", "success");
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save changes.";
      pushToast(msg, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleExportMyData() {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    setExportingData(true);
    try {
      const res = await fetch("/api/account/data");
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        data?: unknown;
        error?: string;
      } | null;
      if (!res.ok || !json?.ok) {
        pushToast(json?.error ?? "Gagal mengekspor data akun.", "error");
        return;
      }
      const blob = new Blob([JSON.stringify(json.data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `capytracker-data-saya-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      pushToast("Seluruh data belajarmu berhasil diunduh (JSON).", "success");
    } finally {
      setExportingData(false);
    }
  }

  async function handleDeleteMyData() {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    if (deleteConfirmText.trim() !== "HAPUS DATA SAYA") {
      pushToast('Ketik persis "HAPUS DATA SAYA" untuk melanjutkan.', "info");
      return;
    }
    setDeletingData(true);
    try {
      const res = await fetch("/api/account/data", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation: deleteConfirmText.trim() }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
      } | null;
      if (!res.ok || !json?.ok) {
        pushToast(json?.error ?? "Gagal menghapus data belajar.", "error");
        return;
      }
      try {
        window.localStorage.clear();
      } catch {
        // Ignore storage errors
      }
      setDeleteModalOpen(false);
      pushToast(json.message ?? "Data belajarmu sudah dihapus.", "success");
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setDeletingData(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        pushToast(error.message, "error");
        return;
      }
      setLogoutModalOpen(false);
      pushToast("Logged out cleanly.", "info");
      router.push("/login");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Logout failed.";
      pushToast(msg, "error");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="space-y-4">
      <PixelCard
        title="TEMA WALLPAPER & PREVIEW CAPYBARA"
        badge={<PixelBadge tone="amber">5 TEMA</PixelBadge>}
      >
        <div className="mb-3 flex flex-wrap items-center gap-3 border border-[#5C4033]/35 bg-[#FAF3E6] rpg-subcard p-2.5">
          <div className="border-2 border-[#3B2314] bg-[#FFFDF9] p-1.5">
            <PixelCapybaraSprite
              className="h-14 w-14"
              mood={capybara.mood}
              fur={capyLoadout.fur}
              accessory={capyLoadout.head}
              outfit={capyLoadout.outfit}
              prop={capyLoadout.prop}
              face={capyLoadout.face}
            />
          </div>
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-pixel text-[10px]">{capybaraName || capybara.capybara_name}</p>
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              Topi: <strong>{capyLoadout.head && capyLoadout.head !== "none" ? capyLoadout.head : "-"}</strong> • Baju:{" "}
              <strong>{capyLoadout.outfit ?? "-"}</strong> • Properti: <strong>{capyLoadout.prop ?? "-"}</strong> • Wajah:{" "}
              <strong>{capyLoadout.face ?? "-"}</strong>
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {WALLPAPER_THEMES.map((wp) => {
            const active = wallpaper === wp.id;
            return (
              <button
                key={wp.id}
                type="button"
                onClick={() => {
                  setWallpaper(wp.id);
                  pushToast(`Wallpaper diubah ke ${wp.label}.`, "info");
                }}
                aria-pressed={active}
                className={`flex flex-col items-start gap-2 border-2 p-2.5 text-left cursor-pointer transition-colors ${
                  active
                    ? "border-[#D97724] bg-[#D97724] text-[#FFFDF9]"
                    : "rpg-subcard border-[#5C4033]/50 bg-[#FAF3E6] text-[#2D1B10] hover:border-[#3B2314]"
                }`}
              >
                <div
                  className="h-9 w-full border-2 border-[#3B2314]"
                  style={{
                    background: `linear-gradient(180deg, ${wp.swatch} 55%, ${wp.dotSwatch} 55%)`,
                  }}
                />
                <div className="min-w-0 w-full">
                  <p className="text-xs font-bold truncate">{wp.label}</p>
                  <p className="text-[10px] opacity-80">{wp.swatch}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 border-t border-[#5C4033]/35 pt-3">
          {[
            {
              key: "focusMode" as const,
              title: "Mode Fokus Tenang",
              desc: "Sembunyikan XP, koin & kartu non-inti.",
            },
            {
              key: "reducedMotion" as const,
              title: "Kurangi Animasi",
              desc: "Matikan animasi latar & pegas UI.",
            },
            {
              key: "sfxEnabled" as const,
              title: "Efek Suara (SFX)",
              desc: "Bunyi klik kayu & chime RPG tipis-tipis.",
            },
          ].map((item) => {
            const on = prefs[item.key];
            return (
              <button
                key={item.key}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => updateComfort({ [item.key]: !on })}
                className={`border-2 p-2.5 text-left cursor-pointer transition-colors ${
                  on
                    ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                    : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold">{item.title}</span>
                  <span className="font-pixel text-[8px]">{on ? "ON" : "OFF"}</span>
                </div>
                <p className="mt-1 text-[11px] opacity-80">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </PixelCard>

      <PixelCard
        title="PROFILE & STUDY PREFERENCES"
        badge={<PixelBadge tone="moss">AKUN</PixelBadge>}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                <label
                  htmlFor="set-username"
                  className="block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
                >
                  Username Unik (@username)
                </label>
                <PixelBadge tone={usernameCooldown.locked ? "amber" : "moss"}>
                  {usernameCooldown.locked ? "COOLDOWN 7 HARI" : "SIAP DIUBAH"}
                </PixelBadge>
              </div>
              <input
                id="set-username"
                type="text"
                required
                maxLength={24}
                disabled={usernameCooldown.locked}
                value={username}
                onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                placeholder="capy_pejuang27"
                className="pixel-input w-full px-3 py-2 text-sm font-mono disabled:opacity-65 disabled:cursor-not-allowed"
              />
              <p className="mt-1 text-[11px] text-[#6e4e37]">
                3–24 karakter (`a-z`, `0-9`, `_`). {usernameCooldown.statusText}
              </p>
            </div>

            <div>
              <label
                htmlFor="set-capy-name"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
              >
                Nama Teman Capybara
              </label>
              <input
                id="set-capy-name"
                type="text"
                maxLength={30}
                value={capybaraName}
                onChange={(e) => setCapybaraName(e.target.value)}
                placeholder="Mochi"
                className="pixel-input w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end">
            <div>
              <label
                htmlFor="set-target-date"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
              >
                Target UTBK Date
              </label>
              <input
                id="set-target-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="pixel-input w-full px-3 py-2 text-sm"
              />
            </div>

            <div className="border-2 border-[#d4be98] bg-[#faf3e6] px-3 py-2 text-xs text-[#3b261c]">
              <p className="font-pixel text-[9px] text-[#8c583a]">
                LIVE COUNTDOWN PREVIEW
              </p>
              <p className="mt-1 font-bold">{liveCountdownPreview.reminderText}</p>
            </div>
          </div>

          <div>
            <label
              htmlFor="set-daily-target"
              className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
            >
              Daily Study Target (Minutes / Day)
            </label>
            <div className="mb-2 flex flex-wrap gap-2">
              {DAILY_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyTarget(mins)}
                  className={`border-2 px-3 py-1 font-pixel text-[10px] cursor-pointer transition-colors ${
                    dailyTarget === mins
                      ? "border-[#3b2314] bg-[#d97724] text-[#fffdf7]"
                      : "border-[#5c3a21] bg-[#fdf3dc] text-[#2a1810] hover:bg-[#f6d089]"
                  }`}
                >
                  {mins} MIN
                </button>
              ))}
            </div>
            <input
              id="set-daily-target"
              type="number"
              min={5}
              max={720}
              value={dailyTarget}
              onChange={(e) => setDailyTarget(Number(e.target.value))}
              className="pixel-input w-36 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]">
              Preferred UTBK/SNBT Subtests
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {UTBK_SUBJECTS.map((subj) => {
                const active = selectedSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => toggleSubject(subj)}
                    aria-pressed={active}
                    className={`flex items-center justify-between border-2 px-3 py-2 text-left text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? "border-[#2d6336] bg-[#c7e6cb] text-[#173a1d]"
                        : "border-[#8b5a2b] bg-[#fffdf7] text-[#2a1810] hover:bg-[#fdf3dc]"
                    }`}
                  >
                    <span>{subj}</span>
                    <span className="font-pixel text-[10px]">
                      {active ? "[x]" : "[ ]"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end border-t-2 border-[#d9c196] pt-4">
            <PixelButton type="submit" variant="moss" loading={saving}>
              SAVE PREFERENCES
            </PixelButton>
          </div>
        </form>
      </PixelCard>

      <PixelCard
        title="PRIVASI, EKSPOR DATA & KRITIK SARAN"
        badge={<PixelBadge tone="sky">PRIVASI</PixelBadge>}
      >
        <div className="flex flex-wrap items-center gap-2">
          <PixelButton
            type="button"
            variant="secondary"
            size="sm"
            loading={exportingData}
            onClick={() => void handleExportMyData()}
          >
            UNDUH SEMUA DATA (JSON)
          </PixelButton>
          <PixelButton
            type="button"
            variant="primary"
            size="sm"
            onClick={() => setFeedbackOpen(true)}
          >
            KIRIM KRITIK &amp; SARAN
          </PixelButton>
          <PixelButton
            type="button"
            variant="danger"
            size="sm"
            onClick={() => {
              setDeleteConfirmText("");
              setDeleteModalOpen(true);
            }}
          >
            HAPUS DATA BELAJAR SAYA
          </PixelButton>
        </div>
      </PixelCard>

      <PixelCard
        title="CATATAN RILIS (DEV PHASE 3/5)"
        badge={<PixelBadge tone="amber">PHASE 3/5</PixelBadge>}
      >
        <ul className="list-disc pl-4 space-y-1 text-xs text-[#2D1B10]">
          <li><strong>UTBK-SNBT 2027</strong>: 7 subtes (160 soal • 195 mnt), <em>Literasi Ilmu Pengetahuan</em> (30 soal), jadwal &amp; aturan SNPMB di Peta Belajar.</li>
          <li><strong>Fitur Aktif</strong>: The Burrow, Peta Belajar, 153 Bank Materi, Bank Soal &amp; CBT, Jadwal Belajar, Analitik Tryout, Kebiasaan + 42 KBBI, Tutor Feynman, Toko 5-slot.</li>
          <li><strong>Akun &amp; UI</strong>: Username unik (cooldown 7 hari), 5 tema pixel, SFX toggle, dan Lapor Kendala.</li>
        </ul>
      </PixelCard>

      <PixelCard title="ACCOUNT & SESSION">
        {isGuest ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs sm:text-sm space-y-1">
              <p className="font-semibold text-[#6e4e37]">Status Sesi</p>
              <p className="font-bold text-[#2a1810]">
                Mode Tamu (Read-Only) — Progres tidak disimpan ke server
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PixelButton
                type="button"
                variant="moss"
                onClick={() => {
                  exitGuestModeClient();
                  router.push("/signup");
                  router.refresh();
                }}
              >
                DAFTAR AKUN GRATIS
              </PixelButton>
              <PixelButton
                type="button"
                variant="primary"
                onClick={() => {
                  exitGuestModeClient();
                  router.push("/login");
                  router.refresh();
                }}
              >
                MASUK AKUN
              </PixelButton>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs sm:text-sm">
              <p className="font-semibold text-[#6e4e37]">Signed in as</p>
              <p className="font-bold text-[#2a1810]">
                @{resolveProfileUsername(profile)} • {email || profile.id}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data.isAdmin && (
                <Link href="/admin">
                  <PixelButton type="button" variant="moss" size="sm">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>BUKA PANEL /ADMIN</span>
                  </PixelButton>
                </Link>
              )}
              <PixelButton
                type="button"
                variant="danger"
                onClick={() => setLogoutModalOpen(true)}
              >
                LOG OUT
              </PixelButton>
            </div>
          </div>
        )}
      </PixelCard>

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        isGuest={isGuest}
      />

      <PixelModal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="KONFIRMASI HAPUS DATA BELAJAR"
        footer={
          <>
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={deletingData}
              onClick={() => setDeleteModalOpen(false)}
            >
              BATAL
            </PixelButton>
            <PixelButton
              type="button"
              variant="danger"
              size="sm"
              loading={deletingData}
              disabled={deleteConfirmText.trim() !== "HAPUS DATA SAYA"}
              onClick={() => void handleDeleteMyData()}
            >
              HAPUS PERMANEN
            </PixelButton>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <p className="leading-relaxed">
            Tindakan ini menghapus riwayat tryout, kebiasaan harian, jadwal belajar, kosakata, sesi Feynman, dan mereset progres akunmu ke Lv.1. Ketik{" "}
            <strong className="font-mono">HAPUS DATA SAYA</strong> untuk mengonfirmasi:
          </p>
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="HAPUS DATA SAYA"
            className="pixel-input w-full px-2.5 py-1.5 text-xs font-mono"
          />
        </div>
      </PixelModal>

      <PixelModal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="CONFIRM LOG OUT"
        footer={
          <>
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={loggingOut}
              onClick={() => setLogoutModalOpen(false)}
            >
              CANCEL
            </PixelButton>
            <PixelButton
              type="button"
              variant="danger"
              size="sm"
              loading={loggingOut}
              onClick={handleLogout}
            >
              SIGN OUT NOW
            </PixelButton>
          </>
        }
      >
        <p className="leading-relaxed">
          Sign out of <strong>{email || resolveProfileUsername(profile)}</strong>? Your
          Burrow progress stays safely stored in Supabase.
        </p>
      </PixelModal>
    </div>
  );
}
