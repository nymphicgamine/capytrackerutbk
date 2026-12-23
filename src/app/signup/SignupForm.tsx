"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { enterGuestModeClient, exitGuestModeClient } from "@/lib/guest";
import { normalizeUsername, validateUsername } from "@/lib/username";
import { PixelIcon } from "@/components/ui/PixelIcons";
import { PixelButton, useToast } from "@/components/ui/PixelUI";

export function SignupForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [emailVerifyPending, setEmailVerifyPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!supabaseConfigured) {
      setErrorMsg(
        "Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local first."
      );
      return;
    }

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const trimmedUsername = normalizeUsername(username);
      if (trimmedUsername) {
        const check = validateUsername(trimmedUsername);
        if (!check.ok) {
          setErrorMsg(check.error);
          pushToast(check.error, "error");
          setLoading(false);
          return;
        }
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: trimmedUsername
            ? { username: trimmedUsername, display_name: trimmedUsername }
            : {},
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        pushToast(error.message, "error");
        return;
      }

      if (data.session) {
        exitGuestModeClient();
        pushToast("Burrow created! Starting fresh at Level 1.", "success");
        router.push("/onboarding");
        router.refresh();
        return;
      }

      if (data.user) {
        setEmailVerifyPending(true);
        pushToast("Check your email to confirm your account.", "info");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Registration failed.";
      setErrorMsg(msg);
      pushToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  if (emailVerifyPending) {
    return (
      <div className="space-y-4 text-sm">
        <div className="border-2 border-[#396a40] bg-[#e7f6e9] p-4 text-[#173a1d]">
          <p className="font-pixel text-xs">CONFIRM YOUR EMAIL</p>
          <p className="mt-2 leading-relaxed">
            We sent a confirmation link to <strong>{email}</strong>. Click it to
            open your clean Level 1 Burrow and personalize your study target.
          </p>
          <p className="mt-2 border-t border-[#396a40]/30 pt-2 text-xs leading-relaxed">
            Belum masuk Inbox? Cek folder <strong>Spam / Promotions</strong> lalu
            klik <strong>&quot;Not Spam&quot;</strong> agar email berikutnya masuk
            langsung ke Inbox.
          </p>
        </div>
        <Link href="/login" className="block text-center">
          <PixelButton type="button" variant="secondary" className="w-full">
            BACK TO SIGN IN
          </PixelButton>
        </Link>
      </div>
    );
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
          htmlFor="signup-name"
          className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
        >
          Username Unik (Opsional — 3–24 huruf kecil/angka/_)
        </label>
        <input
          id="signup-name"
          type="text"
          maxLength={24}
          value={username}
          onChange={(e) => setUsername(normalizeUsername(e.target.value))}
          placeholder="contoh: nadia_capy27"
          className="pixel-input w-full px-3 py-2.5 text-sm font-mono"
        />
      </div>

      <div>
        <label
          htmlFor="signup-email"
          className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
        >
          Email Address
        </label>
        <input
          id="signup-email"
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
        <label
          htmlFor="signup-password"
          className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
        >
          Password (Min. 8 characters)
        </label>
        <input
          id="signup-password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="pixel-input w-full px-3 py-2.5 text-sm"
        />
      </div>

      <div>
        <label
          htmlFor="signup-confirm"
          className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
        >
          Confirm Password
        </label>
        <input
          id="signup-confirm"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="••••••••"
          className="pixel-input w-full px-3 py-2.5 text-sm"
        />
      </div>

      <PixelButton
        type="submit"
        variant="moss"
        loading={loading}
        className="w-full"
      >
        DIG MY NEW BURROW
      </PixelButton>

      <div className="border-t-2 border-[#eadcc2] pt-3">
        <PixelButton
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            enterGuestModeClient();
            pushToast("Masuk Mode Tamu (Read-Only).", "info");
            router.push("/");
            router.refresh();
          }}
          className="w-full"
        >
          <PixelIcon name="burrow" className="h-3.5 w-3.5" />
          <span>COBA MODE TAMU DULU (READ-ONLY)</span>
        </PixelButton>
      </div>

      <p className="pt-1 text-center text-xs text-[#6e4e37]">
        Already have a Burrow?{" "}
        <Link
          href="/login"
          className="font-bold text-[#d97724] underline hover:text-[#8b5a2b]"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
