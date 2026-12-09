"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  NAV_DESTINATIONS,
  formatUtbkCountdown,
  xpForNextLevel,
  type BurrowData,
} from "@/lib/types";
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
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const { profile, progression, capybara } = data;
  const nextLevelXp = xpForNextLevel(progression.level);
  const greetingName =
    profile.preferred_study_name?.trim() || profile.display_name;
  const countdown = formatUtbkCountdown(
    profile.target_date,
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
      pushToast("Signed out safely. Rest well!", "info");
      router.push("/login");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to sign out.";
      pushToast(msg, "error");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Single Authoritative Chestnut Top HUD */}
      <header className="sticky top-0 z-30 border-b-4 border-[#261710] bg-[#3b261c] text-[#fffdf9]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              aria-label="Toggle navigation menu"
              className="lg:hidden border-2 border-[#261710] bg-[#faf3e6] px-2.5 py-1.5 font-pixel text-[10px] text-[#2a1810] cursor-pointer"
            >
              {mobileNavOpen ? "CLOSE" : "MENU"}
            </button>

            <Link href="/" className="flex items-center gap-2.5">
              <div className="border-2 border-[#8c583a] bg-[#faf3e6] p-0.5">
                <PixelCapybaraSprite
                  className="h-8 w-8"
                  mood={capybara.mood}
                  accessory={capybara.equipped_accessory}
                />
              </div>
              <div>
                <span className="block font-pixel text-xs sm:text-sm text-[#ffd166]">
                  CAPYTRACKER
                </span>
                <span className="block text-xs text-[#e8d6bc]">
                  Hi, <strong>{greetingName}</strong>
                </span>
              </div>
            </Link>
          </div>

          {/* Live Player Stats (Custom Pixel Icons — Zero OS Emojis) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="border-2 border-[#8c583a] bg-[#261710] px-2.5 py-1 text-xs">
              <span className="font-pixel text-[10px] text-[#ffd166]">
                LV.{progression.level}
              </span>
              <span className="ml-2 font-retro text-base text-[#fffdf9]">
                {progression.xp}/{nextLevelXp} XP
              </span>
            </div>

            <div
              title="Coins"
              className="inline-flex items-center gap-1.5 border-2 border-[#261710] bg-[#faf3e6] px-2.5 py-1 text-xs font-bold text-[#3b261c]"
            >
              <PixelIcon name="coin" className="h-4 w-4" />
              <span className="font-retro text-base leading-none">
                {progression.coins}
              </span>
            </div>

            <div
              title="Study Streak"
              className="inline-flex items-center gap-1.5 border-2 border-[#261710] bg-[#faf3e6] px-2.5 py-1 text-xs font-bold text-[#3b261c]"
            >
              <PixelIcon name="flame" className="h-4 w-4" />
              <span className="font-retro text-base leading-none">
                {progression.streak}d
              </span>
            </div>

            <div
              title="Daily Study Goal"
              className="hidden sm:inline-flex items-center gap-1.5 border-2 border-[#2d6336] bg-[#e7f6e9] px-2.5 py-1 text-xs font-bold text-[#173a1d]"
            >
              <PixelIcon name="target" className="h-4 w-4" />
              <span className="font-retro text-base leading-none">
                {profile.daily_study_target_mins}m/day
              </span>
            </div>
          </div>
        </div>

        {/* Live H-Days UTBK Countdown & Daily Study Reminder Strip */}
        <div className="border-t-2 border-[#543627] bg-[#2c1b13]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
            <div className="flex items-center gap-2 text-[#faf3e6]">
              <PixelIcon name="calendar" className="h-4 w-4" />
              <span className="font-semibold">{countdown.reminderText}</span>
            </div>
            <Link
              href="/settings"
              className="font-pixel text-[9px] text-[#ffd166] underline hover:text-[#fffdf9]"
            >
              {countdown.isUnset ? "ATUR TANGGAL" : "UBAH TARGET"}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content + Lean Sidebar */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row gap-5 px-4 py-5">
        <aside
          className={`${
            mobileNavOpen ? "block" : "hidden"
          } lg:block w-full lg:w-64 shrink-0`}
        >
          <div className="pixel-box p-3.5 space-y-3">
            <nav aria-label="Burrow Navigation" className="space-y-1.5">
              {NAV_DESTINATIONS.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={`flex items-center justify-between gap-2 border-2 px-3 py-2 text-xs font-bold transition-colors ${
                      isActive
                        ? "border-[#3b261c] bg-[#d97724] text-[#fffdf9] shadow-[0_2px_0_0_#3b261c]"
                        : "border-[#d8c4a0] bg-[#faf3e6] text-[#2a1810] hover:border-[#3b261c] hover:bg-[#fffdf9]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <PixelIcon name={item.icon} className="h-4 w-4" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge === "SOON" && (
                      <span
                        className={`shrink-0 border px-1 py-0.5 font-pixel text-[8px] ${
                          isActive
                            ? "border-[#fffdf9] bg-[#8b4513] text-[#fffdf9]"
                            : "border-[#8c583a] bg-[#fffdf9] text-[#5c3a21]"
                        }`}
                      >
                        SOON
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="border-t-2 border-[#eadcc2] pt-3 space-y-2.5">
              <PixelButton
                type="button"
                variant="danger"
                size="sm"
                className="w-full"
                onClick={() => setLogoutModalOpen(true)}
              >
                LOG OUT
              </PixelButton>

              <a
                href="https://instagram.com/yayi.kha"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 border border-[#e3d2b4] bg-[#faf3e6] px-2.5 py-1.5 text-[11px] font-semibold text-[#6e4e37] transition-colors hover:border-[#3b261c] hover:text-[#2a1810]"
              >
                <PixelIcon name="instagram" className="h-3.5 w-3.5" />
                <span>built by @yayi.kha</span>
              </a>
            </div>
          </div>
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <PixelModal
        open={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="LEAVE THE BURROW?"
        footer={
          <>
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={loggingOut}
              onClick={() => setLogoutModalOpen(false)}
            >
              STAY COZY
            </PixelButton>
            <PixelButton
              type="button"
              variant="danger"
              size="sm"
              loading={loggingOut}
              onClick={handleLogout}
            >
              SIGN OUT
            </PixelButton>
          </>
        }
      >
        <p className="leading-relaxed">
          {capybara.capybara_name} will keep the hearth warm while you are away.
          Your personal progress is safely saved to your account.
        </p>
      </PixelModal>
    </div>
  );
}
