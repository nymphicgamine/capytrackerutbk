"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle, ChevronDown, MessageSquarePlus, Palette, ShieldCheck, SlidersHorizontal, Sparkles, Volume2 } from "lucide-react";
import { playSfx } from "@/lib/sfx";
import { resolveProfileUsername } from "@/lib/username";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  NAV_DESTINATIONS,
  formatUtbkCountdown,
  xpForNextLevel,
  type BurrowData,
} from "@/lib/types";
import { WALLPAPER_THEMES } from "@/lib/theme-config";
import { useComfortPrefs, useThemeMode } from "@/lib/useTheme";
import { useCapybaraLoadout } from "@/lib/useCapybaraLoadout";
import { useUtbkTrackerStore } from "@/lib/useUtbkTrackerStore";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";
import { FeedbackModal } from "./FeedbackModal";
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
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackCategory, setFeedbackCategory] = useState<"bug" | "fitur">("bug");
  const [loggingOut, setLoggingOut] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);
  const activeWallpaper =
    WALLPAPER_THEMES.find((w) => w.id === wallpaper) ?? WALLPAPER_THEMES[0];

  const { profile, progression, capybara } = data;
  const { loadout: capyLoadout } = useCapybaraLoadout(profile.id, {
    fur: capybara.equipped_fur ?? undefined,
    head: capybara.equipped_accessory ?? "yuzu",
    outfit: capybara.equipped_outfit ?? null,
    unlocked: capybara.unlocked_items ?? undefined,
  });
  const { state: trackerState } = useUtbkTrackerStore(
    profile.id,
    profile.target_date
  );
  const nextLevelXp = xpForNextLevel(progression.level);
  const greetingName = resolveProfileUsername(profile);
  const effectiveTargetDate = trackerState.targetDate || profile.target_date;
  const countdown = formatUtbkCountdown(
    effectiveTargetDate,
    profile.daily_study_target_mins
  );

  // Non-blocking route view telemetry + local access counter for User Study Analytics
  useEffect(() => {
    if (!pathname) return;
    try {
      const key = `capytracker_route_views_v1:${profile.id || "guest"}`;
      const raw = window.localStorage.getItem(key);
      const counts = (raw ? JSON.parse(raw) : {}) as Record<string, number>;
      counts[pathname] = (counts[pathname] ?? 0) + 1;
      window.localStorage.setItem(key, JSON.stringify(counts));
    } catch {
      // Ignore storage quota
    }
    void fetch("/api/telemetry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType: "page_view", route: pathname }),
    }).catch(() => {});
  }, [pathname, profile.id]);

  // Lightweight runtime error telemetry (Phase 3/5 issue detection, zero PII, max 3/session)
  useEffect(() => {
    let sent = 0;
    const report = (rawMsg: string) => {
      if (sent >= 3) return;
      sent += 1;
      const cleanDetail = rawMsg.replace(/https?:\/\/[^\s)]+/g, "[url]").slice(0, 180);
      void fetch("/api/telemetry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "client_error",
          route: window.location.pathname || "/",
          detail: cleanDetail || "runtime_error",
        }),
      }).catch(() => {});
    };
    const onErr = (ev: ErrorEvent) => report(ev.message || "window_error");
    const onRej = (ev: PromiseRejectionEvent) =>
      report(ev.reason instanceof Error ? ev.reason.message : String(ev.reason ?? "unhandled_rejection"));
    window.addEventListener("error", onErr);
    window.addEventListener("unhandledrejection", onRej);
    return () => {
      window.removeEventListener("error", onErr);
      window.removeEventListener("unhandledrejection", onRej);
    };
  }, []);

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
    <div className="min-h-dvh flex flex-col">
      {/* Adaptive Top Header */}
      <header className="sticky top-0 z-30 border-b-2 border-[var(--header-border)] bg-[var(--header-bg)] text-[#FFFDF9] shadow-[0_3px_0_#1A0F09] transition-colors">
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2">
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
                  fur={capyLoadout.fur}
                  accessory={capyLoadout.head}
                  outfit={capyLoadout.outfit}
                  prop={capyLoadout.prop}
                  face={capyLoadout.face}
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
            <div>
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
                  prefs.focusMode || prefs.reducedMotion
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
                    className="pixel-box absolute right-3 top-full z-40 mt-1.5 w-64 max-w-[calc(100vw-1.5rem)] p-2.5 space-y-2 text-[#2D1B10]"
                  >
                    <p className="px-1 font-pixel text-[8px] text-[#8c583a]">
                      KENYAMANAN BACA &amp; FOKUS
                    </p>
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
                      onClick={() => {
                        playSfx("click");
                        updateComfort({ reducedMotion: !prefs.reducedMotion });
                      }}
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

                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.sfxEnabled}
                      onClick={() => {
                        const next = !prefs.sfxEnabled;
                        updateComfort({ sfxEnabled: next });
                        if (next) setTimeout(() => playSfx("equip"), 20);
                      }}
                      className={`flex w-full items-center justify-between gap-2 border px-2 py-1.5 text-left text-xs font-bold cursor-pointer ${
                        prefs.sfxEnabled
                          ? "border-2 border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                          : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10]"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <Volume2 className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Efek Suara (SFX)</span>
                      </span>
                      <span className="font-pixel text-[8px] shrink-0">
                        {prefs.sfxEnabled ? "ON" : "OFF"}
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <div>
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
                    className="pixel-box absolute right-3 top-full z-40 mt-1.5 w-52 max-w-[calc(100vw-1.5rem)] p-2 space-y-1"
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
                            playSfx("equip");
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
                                background: `linear-gradient(180deg, ${wp.swatch} 55%, ${wp.dotSwatch} 55%)`,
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
        <div className="border-t-2 border-[var(--header-border)] bg-[var(--header-strip-bg)] transition-colors">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-1 text-[11px]">
            <div className="flex items-center gap-1.5 text-[#faf3e6]">
              <PixelIcon name="calendar" className="h-3.5 w-3.5" />
              <span className="font-semibold">{countdown.reminderText}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                title="CapyTracker sedang dalam tahap pengembangan aktif (Phase 3 dari 5)"
                className="inline-flex items-center gap-1 border border-[#E9A825]/70 bg-[#3B2314] px-1.5 py-0.5 font-pixel text-[8px] text-[#E9A825]"
              >
                DEV PHASE 3/5
              </span>
              <button
                type="button"
                onClick={() => {
                  setFeedbackCategory("bug");
                  setFeedbackOpen(true);
                }}
                className="font-pixel text-[8px] text-[#ffcf99] underline hover:text-[#fffdf9] cursor-pointer"
              >
                LAPOR KENDALA
              </button>
              <span className="hidden md:inline text-[11px] text-[#e8d6bc]">
                • UTBK-SNBT 2027: 160 Soal • 195 Menit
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
                const effectivePath = pendingHref ?? pathname;
                const isActive =
                  effectivePath === item.href ||
                  (item.href === "/materials" && effectivePath === "/bank-materi");
                const isLoadingTarget = pendingHref === item.href && pathname !== item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onClick={() => {
                      playSfx("nav");
                      if (pathname !== item.href) setPendingHref(item.href);
                      setMobileNavOpen(false);
                    }}
                    className={`nav-link-spring flex items-center justify-between gap-2 border px-2.5 py-1.5 text-xs font-bold ${
                      isActive
                        ? "border-2 border-[#3B2314] bg-[#D97724] text-[#FFFDF9] shadow-[0_2px_0_0_#3B2314]"
                        : "rpg-subcard border-[#5C4033]/50 bg-[#FAF3E6] text-[#2D1B10] hover:border-[#3B2314] hover:bg-[#FFFDF9]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2 truncate">
                      <PixelIcon name={item.icon} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {isLoadingTarget && (
                      <span
                        aria-hidden="true"
                        className="inline-block h-2.5 w-2.5 shrink-0 animate-spin border-2 border-current border-t-transparent"
                      />
                    )}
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
              <div className="rpg-subcard border border-[#D97724]/55 bg-[#FAF3E6] p-2 text-[11px] leading-snug text-[#2D1B10]">
                <p className="flex items-center gap-1 font-pixel text-[8px] text-[#D97724]">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  <span>DEVELOPMENT PHASE 3/5</span>
                </p>
                <p className="mt-1 opacity-90">
                  Menemukan bug, error, atau data belum sinkron? Laporkan agar segera kami perbaiki.
                </p>
              </div>

              {data.isAdmin && (
                <Link
                  href="/admin"
                  prefetch={true}
                  onClick={() => {
                    playSfx("nav");
                    setMobileNavOpen(false);
                  }}
                  className={`nav-link-spring flex items-center justify-between gap-2 border-2 px-2.5 py-1.5 text-xs font-bold ${
                    pathname === "/admin"
                      ? "border-[#3B2314] bg-[#3A7D44] text-[#FFFDF9]"
                      : "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d] hover:bg-[#d5f0d9]"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Panel Admin (/admin)</span>
                  </span>
                  <span className="font-pixel text-[8px] shrink-0">DEV</span>
                </Link>
              )}

              <PixelButton
                type="button"
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={() => {
                  setFeedbackCategory("bug");
                  setFeedbackOpen(true);
                }}
              >
                <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" />
                <span>LAPOR KENDALA / SARAN</span>
              </PixelButton>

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

              <a
                href="https://x.com/secangkirkoopie"
                target="_blank"
                rel="noopener noreferrer"
                className="focus-hide rpg-subcard flex items-center justify-center gap-1.5 border border-[#e3d2b4] bg-[#faf3e6] px-2 py-1 text-[11px] font-semibold text-[#6e4e37] transition-colors hover:border-[#3b261c] hover:text-[#2a1810]"
              >
                <span className="font-pixel text-[9px]">X</span>
                <span>twitter @secangkirkoopie</span>
              </a>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-x-hidden">{children}</main>
      </div>

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        initialCategory={feedbackCategory}
      />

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
