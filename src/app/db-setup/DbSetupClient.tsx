"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PixelCapybaraSprite } from "@/components/PixelCapybaraSprite";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  useToast,
} from "@/components/ui/PixelUI";

export function DbSetupClient({
  errorMessage,
  fixSql,
}: {
  errorMessage: string;
  fixSql: string;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [checking, setChecking] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleCopySql() {
    try {
      await navigator.clipboard.writeText(fixSql);
      pushToast("SQL copied! Paste & Run in Supabase SQL Editor.", "success");
      return;
    } catch {
      // Webview fallback when Async Clipboard API is restricted
      const area = document.createElement("textarea");
      area.value = fixSql;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.focus();
      area.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(area);
      if (copied) {
        pushToast("SQL copied! Paste & Run in Supabase SQL Editor.", "success");
        return;
      }
      pushToast("Select and copy the SQL block manually.", "info");
    }
  }

  function handleRecheck() {
    setChecking(true);
    router.refresh();
    window.setTimeout(() => setChecking(false), 1200);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl space-y-4">
        <div className="flex items-center gap-4 border-3 border-[#3b2314] bg-[#fff9eb] p-4 shadow-[0_4px_0_0_#3b2314]">
          <PixelCapybaraSprite className="h-14 w-14 shrink-0" />
          <div>
            <PixelBadge tone="berry">SUPABASE PERMISSION / SCHEMA FIX</PixelBadge>
            <h1 className="mt-2 font-pixel text-xs sm:text-sm text-[#2a1810]">
              ONE QUICK SQL GRANT NEEDED
            </h1>
          </div>
        </div>

        <PixelCard
          title="DATABASE DIAGNOSTIC"
          badge={
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleCopySql}
            >
              COPY SQL FIX
            </PixelButton>
          }
        >
          <div className="space-y-4 text-xs sm:text-sm">
            <div
              role="alert"
              className="border-2 border-[#9e341e] bg-[#fde8e3] p-3 font-mono text-xs text-[#5e1b0d]"
            >
              {errorMessage}
            </div>

            <p className="leading-relaxed text-[#2a1810]">
              Run the SQL below (or re-run updated{" "}
              <code className="font-mono font-bold">supabase/schema.sql</code>)
              in <strong>Supabase Dashboard → SQL Editor → New Query</strong>,
              then click <strong>Check Again</strong>:
            </p>

            <pre className="max-h-72 overflow-auto border-2 border-[#3b2314] bg-[#2a1810] p-3.5 font-mono text-xs text-[#fff9eb]">
              <code>{fixSql}</code>
            </pre>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#d9c196] pt-4">
              <PixelButton
                type="button"
                variant="danger"
                size="sm"
                loading={loggingOut}
                onClick={handleLogout}
              >
                LOG OUT
              </PixelButton>

              <PixelButton
                type="button"
                variant="moss"
                loading={checking}
                onClick={handleRecheck}
              >
                CHECK AGAIN → ENTER BURROW
              </PixelButton>
            </div>
          </div>
        </PixelCard>
      </div>
    </main>
  );
}
