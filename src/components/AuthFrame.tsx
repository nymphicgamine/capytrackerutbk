import React from "react";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";
import { PixelBadge, PixelCard } from "./ui/PixelUI";

export function AuthFrame({
  title,
  supabaseConfigured,
  children,
}: {
  title: string;
  supabaseConfigured: boolean;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 border-3 border-[#3b2314] bg-[#fff9eb] p-2 shadow-[0_4px_0_0_#3b2314]">
            <PixelCapybaraSprite className="h-16 w-16" />
          </div>
          <PixelBadge tone="amber">LOCK IN AGIT, UTBK SUDAH DEKAT</PixelBadge>
          <h1 className="mt-3 font-pixel text-lg sm:text-xl text-[#2a1810]">
            CAPYTRACKER
          </h1>
        </div>

        {!supabaseConfigured && (
          <div
            role="status"
            className="mb-4 border-3 border-[#8b5a2b] bg-[#fef3c7] p-3.5 text-xs text-[#3b2314] shadow-[0_3px_0_0_#3b2314]"
          >
            <p className="font-pixel text-[10px] text-[#8b5a2b]">
              [SETUP REQUIRED] SUPABASE KEYS NOT SET
            </p>
            <p className="mt-1.5 leading-relaxed">
              Paste <code className="font-mono font-bold">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
              and <code className="font-mono font-bold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              into <code className="font-mono font-bold">.env.local</code>, run{" "}
              <code className="font-mono font-bold">supabase/schema.sql</code> in
              Supabase SQL Editor, then restart the server.
            </p>
          </div>
        )}

        <PixelCard title={title}>
          {children}
        </PixelCard>
      </div>
    </main>
  );
}
