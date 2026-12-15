"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Eye, Palette, Sparkles, SlidersHorizontal } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  NAV_DESTINATIONS,
  formatUtbkCountdown,
  xpForNextLevel,
  type BurrowData,
} from "@/lib/types";
import {
  WALLPAPER_THEMES,
  useComfortPrefs,
  useThemeMode,
  useUtbkTrackerStore,
} from "@/lib/useUtbkTrackerStore";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";
import { PixelIcon } from "./ui/PixelIcons";
import { PixelButton, PixelModal, useToast } from "./ui/PixelUI";

export function AppShell({
  data,
  children,
}: {
  data: BurrowData;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { pushToast } = useToast();
  const { wallpaper, setWallpaper } = useThemeMode();
  const { prefs, updateComfort } = useComfortPrefs();
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [comfortOpen, setComfortOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const activeWallpaper =
    WALLPAPER_THEMES.find((w) => w.id === wallpaper) ?? WALLPAPER_THEMES[0];

  const { profile, progression, capybara } = data;
  const { state: trackerState } = useUtbkTrackerStore(
    profile.id,
    profile.target_date
  );
  const nextLevelXp = xpForNextLevel(progression.level);
  const greetingName =
    profile.preferred_study_name?.trim() || profile.display_name;
  const effectiveTargetDate = trackerState.targetDate || profile.target_date;
  const countdown = formatUtbkCountdown(
    effectiveTargetDate,
    profile.daily_study_target_mins
  );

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
      pushToast("Berhasil keluar akun. Selamat beristirahat!", "info");
      router.push("/login");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal keluar akun.";
      pushToast(msg, "error");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Espresso Top Header (#2D1B10) */}
      <header className="sticky top-0 z-30 border-b-2 border-[#3B2314] bg-[#2D1B10] text-[#FFFDF9] shadow-[0_3px_0_#1A0F09]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label="Buka atau tutup menu navigasi"
              className="lg:hidden border-2 border-[#3B2314] bg-[#FAF3E6] px-2 py-1 font-pixel text-[9px] text-[#2D1B10] cursor-pointer"
            >
              {mobileNavOpen ? "TUTUP" : "MENU"}
            </button>

            <Link href="/" className="flex items-center gap-2">
              <div className="border-2 border-[#8c583a] bg-[#faf3e6] p-0.5">
                <PixelCapybaraSprite
                  className="h-7 w-7"
                  mood={capybara.mood}
                  accessory={capybara.equipped_accessory}
                />
              </div>
              <div>
                <span className="block font-pixel text-[11px] sm:text-xs text-[#E9A825]">
                  CAPYTRACKER
                </span>
                <span className="block text-[11px] text-[#e8d6bc]">
                  Halo, <strong>{greetingName}</strong>
                </span>
              </div>
            </Link>
          </div>

          {/* Live Player Stats + Kenyamanan Baca & Fokus + Tema Wallpaper Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setComfortOpen((prev) => !prev);
                  setWallpaperOpen(false);
                }}
                aria-expanded={comfortOpen}
                aria-label="Kenyamanan Baca & Fokus"
                title="Kenyamanan Baca & Fokus"
                className={`pixel-btn inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold cursor-pointer ${
                  prefs.focusMode || prefs.readingComfort || prefs.reducedMotion
                    ? "bg-[#3A7D44] text-[#FFFDF9]"
                    : "bg-[#3B2314] text-[#FFFDF9]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[#E9A825]" />
                <span className="hidden md:inline">Kenyamanan</span>
              </button>

              {comfortOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setComfortOpen(false)}
                  />
                  <div
                    role="dialog"
                    aria-label="Kenyamanan Baca & Fokus"
                    className="pixel-box absolute right-0 z-40 mt-1.5 w-64 p-2.5 space-y-2 text-[#2D1B10]"
                  >
                    <p className="px-1 font-pixel text-[8px] text-[#8c583a]">
                      KENYAMANAN BACA &amp; FOKUS
                    </p>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.readingComfort}
                      onClick={() => updateComfort({ readingComfort: !prefs.readingComfort })}
                      className={`flex w-full items-center justify-between gap-2 border px-2 py-1.5 text-left text-xs font-bold cursor-pointer ${
                        prefs.readingComfort
                          ? "border-2 border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                          : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10]"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Spasi Baca Lega</span>
                      </span>
                      <span className="font-pixel text-[8px] shrink-0">
                        {prefs.readingComfort ? "ON" : "OFF"}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.focusMode}
                      onClick={() => updateComfort({ focusMode: !prefs.focusMode })}
                      className={`flex w-full items-center justify-between gap-2 border px-2 py-1.5 text-left text-xs font-bold cursor-pointer ${
                        prefs.focusMode
                          ? "border-2 border-[#D97724] bg-[#fde8d7] text-[#2D1B10]"
                          : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10]"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Mode Fokus Tenang</span>
                      </span>
                      <span className="font-pixel text-[8px] shrink-0">
                        {prefs.focusMode ? "ON" : "OFF"}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.reducedMotion}
                      onClick={() => updateComfort({ reducedMotion: !prefs.reducedMotion })}
                      className={`flex w-full items-center justify-between gap-2 border px-2 py-1.5 text-left text-xs font-bold cursor-pointer ${
                        prefs.reducedMotion
                          ? "border-2 border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                          : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10]"
                      }`}
                    >
                      <span className="truncate">Kurangi Animasi</span>
                      <span className="font-pixel text-[8px] shrink-0">
                        {prefs.reducedMotion ? "ON" : "OFF"}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setWallpaperOpen((prev) => !prev);
                  setComfortOpen(false);
                }}
                aria-expanded={wallpaperOpen}
                aria-label="Pilih Tema Wallpaper"
                title="Tema Wallpaper"
                className="pixel-btn inline-flex items-center gap-1.5 bg-[#3B2314] px-2 py-1 text-[11px] font-bold text-[#E9A825] cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 shrink-0 border border-[#FFFDF9]/70"
                  style={{ backgroundColor: activeWallpaper.swatch }}
                />
                <Palette className="h-3.5 w-3.5 text-[#E9A825]" />
                <span className="hidden sm:inline">{activeWallpaper.label}</span>
                <ChevronDown className="h-3 w-3 opacity-80" />
              </button>

              {wallpaperOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setWallpaperOpen(false)}
                  />
                  <div
                    role="menu"
                    aria-label="Tema Wallpaper"
                    className="pixel-box absolute right-0 z-40 mt-1.5 w-52 p-2 space-y-1"
                  >
                    <p className="px-1.5 py-0.5 font-pixel text-[8px] text-[#8c583a]">
                      TEMA WALLPAPER
                    </p>
                    {WALLPAPER_THEMES.map((wp) => {
                      const active = wp.id === wallpaper;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            setWallpaper(wp.id);
                            setWallpaperOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 border px-2 py-1.5 text-left text-xs font-bold cursor-pointer transition-colors ${
                            active
                              ? "border-2 border-[#D97724] bg-[#D97724] text-[#FFFDF9]"
                              : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10] hover:border-[#3B2314]"
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="inline-block h-3.5 w-3.5 shrink-0 border border-[#3B2314]"
                              style={{
                                backgroundColor: wp.swatch,
                                backgroundImage: `radial-gradient(${wp.dotSwatch} 1px, transparent 1px)`,
                                backgroundSize: "4px 4px",
                              }}
                            />
                            <span className="truncate">{wp.label}</span>
                          </span>
                          {active && (
                            <span className="font-pixel text-[8px] shrink-0">OK</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="focus-hide border-2 border-[#8c583a] bg-[#1e120a] px-2 py-0.5 text-xs">
              <span className="font-pixel text-[9px] text-[#E9A825]">
                LV.{progression.level}
              </span>
              <span className="ml-1.5 font-retro text-sm text-[#fffdf9]">
                {progression.xp}/{nextLevelXp} XP
              </span>
            </div>

            <div
              title="Koin Belajar"
              className="focus-hide inline-flex items-center gap-1 border-2 border-[#3B2314] bg-[#FAF3E6] px-2 py-0.5 text-xs font-bold text-[#2D1B10]"
            >
              <PixelIcon name="coin" className="h-3.5 w-3.5" />
              <span className="font-retro text-sm leading-none">
                {progression.coins}
              </span>
            </div>

            <div
              title="Rentetan Hari Belajar"
              className="focus-hide inline-flex items-center gap-1 border-2 border-[#3B2314] bg-[#FAF3E6] px-2 py-0.5 text-xs font-bold text-[#2D1B10]"
            >
              <PixelIcon name="flame" className="h-3.5 w-3.5" />
              <span className="font-retro text-sm leading-none">
                {progression.streak}hr
              </span>
            </div>

            <div
              title="Target Belajar Harian"
              className="focus-hide hidden sm:inline-flex items-center gap-1 border-2 border-[#3A7D44] bg-[#e7f6e9] px-2 py-0.5 text-xs font-bold text-[#173a1d]"
            >
              <PixelIcon name="target" className="h-3.5 w-3.5" />
              <span className="font-retro text-sm leading-none">
                {profile.daily_study_target_mins}m/hari
              </span>
            </div>
          </div>
        </div>

        {/* Live H-Days UTBK Countdown Strip */}
        <div className="border-t-2 border-[#4a2e1b] bg-[#23150c]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-1 text-[11px]">
            <div className="flex items-center gap-1.5 text-[#faf3e6]">
              <PixelIcon name="calendar" className="h-3.5 w-3.5" />
              <span className="font-semibold">{countdown.reminderText}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="hidden md:inline text-[11px] text-[#e8d6bc]">
                UTBK-SNBT 2026: 160 Soal • 195 Menit
              </span>
              <Link
                href="/settings"
                className="font-pixel text-[8px] text-[#E9A825] underline hover:text-[#fffdf9]"
              >
                {countdown.isUnset ? "ATUR TANGGAL" : "UBAH TARGET"}
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content + Sidebar */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row gap-3.5 px-3 py-3.5">
        <aside
          className={`${
            mobileNavOpen ? "block" : "hidden"
          } lg:block w-full lg:w-56 shrink-0`}
        >
          <div className="pixel-box p-2.5 space-y-2.5">
            <nav aria-label="Navigasi CAPYTRACKER" className="space-y-1">
              {NAV_DESTINATIONS.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href === "/materials" && pathname === "/bank-materi");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                      isActive
                        ? "border-2 border-[#3B2314] bg-[#D97724] text-[#FFFDF9] shadow-[0_2px_0_0_#3B2314]"
                        : "rpg-subcard border-[#5C4033]/50 bg-[#FAF3E6] text-[#2D1B10] hover:border-[#3B2314] hover:bg-[#FFFDF9]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2 truncate">
                      <PixelIcon name={item.icon} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge === "SOON" && (
                      <span
                        className={`whitespace-nowrap shrink-0 border px-1 py-0.5 font-pixel text-[8px] ${
                          isActive
                            ? "border-[#fffdf9] bg-[#8b4513] text-[#fffdf9]"
                            : "border-[#5C4033]/50 bg-[#fffdf9] text-[#5c3a21]"
                        }`}
                      >
                        SEGERA
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t-2 border-[#eadcc2]/60 pt-2.5 space-y-2">
              <PixelButton
                type="button"
                variant="danger"
                size="sm"
                className="w-full"
                onClick={() => setLogoutModalOpen(true)}
              >
                KELUAR AKUN
              </PixelButton>

              <a
                href="https://instagram.com/yayi.kha"
                target="_blank"
                rel="noopener noreferrer"
                className="focus-hide rpg-subcard flex items-center justify-center gap-1.5 border border-[#e3d2b4] bg-[#faf3e6] px-2 py-1 text-[11px] font-semibold text-[#6e4e37] transition-colors hover:border-[#3b261c] hover:text-[#2a1810]"
              >
                <PixelIcon name="instagram" className="h-3.5 w-3.5" />
                <span>dibuat oleh @yayi.kha</span>
              </a>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-x-hidden">{children}</main>
      </div>

      <PixelModal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="KELUAR DARI THE BURROW?"
        footer={
          <>
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={loggingOut}
              onClick={() => setLogoutModalOpen(false)}
            >
              TETAP BELAJAR
            </PixelButton>
            <PixelButton
              type="button"
              variant="danger"
              size="sm"
              loading={loggingOut}
              onClick={handleLogout}
            >
              KELUAR AKUN
            </PixelButton>
          </>
        }
      >
        <p className="leading-relaxed">
          {capybara.capybara_name} akan menjaga perapian tetap hangat selama kamu
          istirahat. Semua progres belajarmu sudah tersimpan aman.
        </p>
      </PixelModal>
    </div>
  );
}
