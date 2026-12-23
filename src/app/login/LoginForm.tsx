"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { sanitizeNextPath } from "@/lib/supabase/env";
import { enterGuestModeClient, exitGuestModeClient } from "@/lib/guest";
import { PixelIcon } from "@/components/ui/PixelIcons";
import { PixelButton, useToast } from "@/components/ui/PixelUI";

export function LoginForm({
  supabaseConfigured,
  nextPath,
  initialError,
}: {
  supabaseConfigured: boolean;
  nextPath?: string;
  initialError?: string;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    initialError === "auth_callback_failed"
      ? "Authentication link expired or invalid. Please try again."
      : ""
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!supabaseConfigured) {
      setErrorMsg(
        "Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local first."
      );
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        pushToast(error.message, "error");
        return;
      }

      exitGuestModeClient();
      pushToast("Welcome back to The Burrow!", "success");
      const destination = sanitizeNextPath(nextPath, "/");
      router.push(destination);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to sign in.";
      setErrorMsg(msg);
      pushToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  function handleEnterGuest() {
    enterGuestModeClient();
    pushToast("Masuk sebagai Tamu (Read-Only). Selamat menjelajah!", "info");
    const destination = sanitizeNextPath(nextPath, "/");
    router.push(destination);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="border-2 border-[#9e341e] bg-[#fde8e3] p-3 text-xs font-semibold text-[#5e1b0d]"
        >
          {errorMsg}
        </div>
      )}

      <div>
        <label
          htmlFor="login-email"
          className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
        >
          Email Address
        </label>
        <input
          id="login-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="capy@studyburrow.id"
          className="pixel-input w-full px-3 py-2.5 text-sm"
        />
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <label
            htmlFor="login-password"
            className="block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#b85d14] underline hover:text-[#8b5a2b]"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="login-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="pixel-input w-full px-3 py-2.5 text-sm"
        />
      </div>

      <PixelButton
        type="submit"
        variant="primary"
        loading={loading}
        className="w-full"
      >
        ENTER THE BURROW
      </PixelButton>

      <div className="border-t-2 border-[#eadcc2] pt-3">
        <PixelButton
          type="button"
          variant="secondary"
          onClick={handleEnterGuest}
          className="w-full"
        >
          <PixelIcon name="burrow" className="h-3.5 w-3.5" />
          <span>MASUK MODE TAMU (READ-ONLY)</span>
        </PixelButton>
      </div>

      <p className="pt-1 text-center text-xs text-[#6e4e37]">
        New adventurer?{" "}
        <Link
          href="/signup"
          className="font-bold text-[#4e8b57] underline hover:text-[#396a40]"
        >
          Create a clean account
        </Link>
      </p>
    </form>
  );
}
