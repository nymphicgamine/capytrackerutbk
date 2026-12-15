"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  WALLPAPER_THEMES,
  useComfortPrefs,
  useThemeMode,
} from "@/lib/useUtbkTrackerStore";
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

  const [displayName, setDisplayName] = useState(profile.display_name);
  const [preferredStudyName, setPreferredStudyName] = useState(
    profile.preferred_study_name ?? ""
  );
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

  function toggleSubject(subj: string) {
    setSelectedSubjects((prev) =>
      prev.includes(subj)
        ? prev.filter((item) => item !== subj)
        : [...prev, subj]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = displayName.trim();
    if (!cleanName) {
      pushToast("Display Name cannot be empty.", "error");
      return;
    }

    const clampedMins = Math.min(720, Math.max(5, Number(dailyTarget) || 60));
    const cleanCapyName = capybaraName.trim() || "Mochi";

    setSaving(true);
    try {
      const supabase = createSupabaseBrowserClient();

      const [profileUpdate, capyUpdate] = await Promise.all([
        supabase
          .from("profiles")
          .update({
            display_name: cleanName,
            preferred_study_name: preferredStudyName.trim() || null,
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

      pushToast("Profile & study preferences saved!", "success");
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to save changes.";
      pushToast(msg, "error");
    } finally {
      setSaving(false);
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
        title="TEMA WALLPAPER"
        subtitle="Pilih suasana latar pixel-art favoritmu (tersimpan otomatis di perangkat ini)."
        badge={<PixelBadge tone="amber">5 TEMA</PixelBadge>}
      >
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
                    backgroundColor: wp.swatch,
                    backgroundImage:
                      wp.id === "krem"
                        ? `radial-gradient(${wp.dotSwatch} 1.5px, transparent 1.5px)`
                        : `linear-gradient(to right, ${wp.dotSwatch} 1px, transparent 1px), linear-gradient(to bottom, ${wp.dotSwatch} 1px, transparent 1px)`,
                    backgroundSize: "10px 10px",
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
              key: "readingComfort" as const,
              title: "Spasi Baca Lega",
              desc: "Perlebar spasi baris teks bacaan panjang.",
            },
            {
              key: "focusMode" as const,
              title: "Mode Fokus Tenang",
              desc: "Sembunyikan XP, koin & kartu non-inti.",
            },
            {
              key: "reducedMotion" as const,
              title: "Kurangi Animasi",
              desc: "Matikan efek goyang & konfeti layar.",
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
        subtitle="Changes are isolated to your account via Supabase Row Level Security."
        badge={<PixelBadge tone="moss">WORKING — PHASE 1</PixelBadge>}
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="set-display-name"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
              >
                Display Name
              </label>
              <input
                id="set-display-name"
                type="text"
                required
                maxLength={50}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="pixel-input w-full px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="set-study-name"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
              >
                Preferred Study Name
              </label>
              <input
                id="set-study-name"
                type="text"
                maxLength={40}
                value={preferredStudyName}
                onChange={(e) => setPreferredStudyName(e.target.value)}
                placeholder="Optional nickname"
                className="pixel-input w-full px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="set-capy-name"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
              >
                Capybara Companion Name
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
        title="ACCOUNT & SESSION"
        subtitle="Manage your authenticated Supabase session."
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs sm:text-sm">
            <p className="font-semibold text-[#6e4e37]">Signed in as</p>
            <p className="font-bold text-[#2a1810]">{email || profile.id}</p>
          </div>
          <PixelButton
            type="button"
            variant="danger"
            onClick={() => setLogoutModalOpen(true)}
          >
            LOG OUT
          </PixelButton>
        </div>
      </PixelCard>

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
          Sign out of <strong>{email || profile.display_name}</strong>? Your
          Burrow progress stays safely stored in Supabase.
        </p>
      </PixelModal>
    </div>
  );
}
