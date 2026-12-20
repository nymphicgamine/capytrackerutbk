"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { UTBK_SUBJECTS, type Profile } from "@/lib/types";
import {
  deriveFallbackUsername,
  normalizeUsername,
  resolveProfileUsername,
  validateUsername,
} from "@/lib/username";
import { PixelBadge, PixelButton, PixelCard, useToast } from "@/components/ui/PixelUI";
import { PixelCapybaraSprite } from "@/components/PixelCapybaraSprite";

const DAILY_TARGET_PRESETS = [30, 60, 90, 120];

export function OnboardingForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const { pushToast } = useToast();

  const initialUsername = profile.username
    ? normalizeUsername(profile.username)
    : deriveFallbackUsername(resolveProfileUsername(profile), profile.id);
  const [username, setUsername] = useState(initialUsername);
  const [targetDate, setTargetDate] = useState(profile.target_date ?? "2027-04-20");
  const [dailyTarget, setDailyTarget] = useState<number>(
    profile.daily_study_target_mins || 60
  );
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    profile.preferred_subjects ?? []
  );
  const [saving, setSaving] = useState(false);
  const [skipping, setSkipping] = useState(false);

  function toggleSubject(subject: string) {
    setSelectedSubjects((prev) =>
      prev.includes(subject)
        ? prev.filter((item) => item !== subject)
        : [...prev, subject]
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const check = validateUsername(username);
    if (!check.ok) {
      pushToast(check.error, "error");
      return;
    }
    const clampedDaily = Math.min(720, Math.max(5, Number(dailyTarget) || 60));

    setSaving(true);
    try {
      const userRes = await fetch("/api/account/username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: check.username }),
      });
      const userJson = (await userRes.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;
      if (!userRes.ok || !userJson?.ok) {
        pushToast(userJson?.error ?? "Gagal menyimpan username.", "error");
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("profiles")
        .update({
          target_date: targetDate || null,
          daily_study_target_mins: clampedDaily,
          preferred_subjects: selectedSubjects,
          onboarding_completed: true,
        })
        .eq("id", profile.id)
        .select("id")
        .single();

      if (error || !data) {
        pushToast(error?.message ?? "Could not save preferences.", "error");
        return;
      }

      pushToast("Burrow personalized! Ini panduan singkat buat mulai.", "success");
      router.push("/?guide=1");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save.";
      pushToast(msg, "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleSkip() {
    setSkipping(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("profiles")
        .update({ onboarding_completed: true })
        .eq("id", profile.id)
        .select("id")
        .single();

      if (error || !data) {
        pushToast(error?.message ?? "Could not skip onboarding.", "error");
        return;
      }

      pushToast("Setup dilewati. Ini panduan singkat buat mulai!", "info");
      router.push("/?guide=1");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to skip.";
      pushToast(msg, "error");
    } finally {
      setSkipping(false);
    }
  }

  return (
    <main className="min-h-dvh px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex flex-col sm:flex-row items-center gap-4 border-3 border-[#3b2314] bg-[#fff9eb] p-4 shadow-[0_4px_0_0_#3b2314]">
          <PixelCapybaraSprite className="h-16 w-16 shrink-0" />
          <div className="text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <PixelBadge tone="moss">FRESH START: LV. 1</PixelBadge>
              <PixelBadge tone="amber">OPTIONAL SETUP</PixelBadge>
            </div>
            <h1 className="mt-2 font-pixel text-sm sm:text-base text-[#2a1810]">
              WELCOME TO YOUR BURROW!
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#6e4e37]">
              Personalize your UTBK/SNBT study quest now, or skip and jump right
              in.
            </p>
          </div>
        </div>

        <PixelCard
          title="STUDY ADVENTURER SCROLL"
          subtitle="All fields are editable later in Profile & Settings."
          badge={
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              loading={skipping}
              disabled={saving}
              onClick={handleSkip}
            >
              SKIP FOR NOW →
            </PixelButton>
          }
        >
          <form onSubmit={handleSave} className="space-y-5">
            <div>
              <label
                htmlFor="ob-username"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
              >
                Username Unik (@username)
              </label>
              <input
                id="ob-username"
                type="text"
                required
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(normalizeUsername(e.target.value))}
                placeholder="capy_pejuang27"
                className="pixel-input w-full px-3 py-2 text-sm font-mono"
              />
              <p className="mt-1 text-[11px] text-[#6e4e37]">
                3–24 karakter (`a-z`, `0-9`, `_`). Setelah dikunci, username hanya dapat diubah 1 kali setiap 7 hari.
              </p>
            </div>

            <div>
              <label
                htmlFor="ob-target-date"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
              >
                Target UTBK Date (Optional — Powers Live H-Days Countdown)
              </label>
              <input
                id="ob-target-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="pixel-input w-full max-w-xs px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="ob-daily-target"
                className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
              >
                Daily Study Target (Minutes / Day)
              </label>
              <div className="mb-2 flex flex-wrap gap-2">
                {DAILY_TARGET_PRESETS.map((mins) => (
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
                id="ob-daily-target"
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
                Preferred Subjects (Select Focus Subtests)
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

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t-2 border-[#d9c196] pt-4">
              <PixelButton
                type="button"
                variant="secondary"
                loading={skipping}
                disabled={saving}
                onClick={handleSkip}
              >
                SKIP FOR NOW
              </PixelButton>
              <PixelButton
                type="submit"
                variant="moss"
                loading={saving}
                disabled={skipping}
              >
                SAVE & ENTER THE BURROW
              </PixelButton>
            </div>
          </form>
        </PixelCard>
      </div>
    </main>
  );
}
