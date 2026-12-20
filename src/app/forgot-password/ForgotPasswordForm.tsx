"use client";

import React, { useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PixelButton, useToast } from "@/components/ui/PixelUI";

export function ForgotPasswordForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const { pushToast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        }
      );

      if (error) {
        setErrorMsg(error.message);
        pushToast(error.message, "error");
        return;
      }

      setSent(true);
      pushToast("Password reset link sent!", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to send reset link.";
      setErrorMsg(msg);
      pushToast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4 text-sm">
        <div className="border-2 border-[#396a40] bg-[#e7f6e9] p-4 text-[#173a1d]">
          <p className="font-pixel text-xs">CHECK YOUR INBOX</p>
          <p className="mt-2 leading-relaxed">
            If an account exists for <strong>{email}</strong>, a password
            recovery scroll is on its way.
          </p>
          <p className="mt-2 border-t border-[#396a40]/30 pt-2 text-xs leading-relaxed">
            Belum terlihat? Cek folder <strong>Spam / Promotions</strong> dan
            tandai <strong>&quot;Not Spam&quot;</strong>.
          </p>
        </div>
        <Link href="/login" className="block">
          <PixelButton type="button" variant="secondary" className="w-full">
            RETURN TO SIGN IN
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
          htmlFor="forgot-email"
          className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
        >
          Registered Email
        </label>
        <input
          id="forgot-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="capy@studyburrow.id"
          className="pixel-input w-full px-3 py-2.5 text-sm"
        />
      </div>

      <PixelButton
        type="submit"
        variant="primary"
        loading={loading}
        className="w-full"
      >
        SEND RECOVERY LINK
      </PixelButton>

      <p className="pt-2 text-center text-xs text-[#6e4e37]">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="font-bold text-[#d97724] underline hover:text-[#8b5a2b]"
        >
          Back to Sign In
        </Link>
      </p>
    </form>
  );
}
