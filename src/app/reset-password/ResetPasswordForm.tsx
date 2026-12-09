"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PixelButton, useToast } from "@/components/ui/PixelUI";

export function ResetPasswordForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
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

    if (password.length < 8) {
      setErrorMsg("New password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setErrorMsg(error.message);
        pushToast(error.message, "error");
        return;
      }

      pushToast("Password updated! Entering The Burrow...", "success");
      router.push("/");
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to update password.";
      setErrorMsg(msg);
      pushToast(msg, "error");
    } finally {
      setLoading(false);
    }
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
          htmlFor="reset-password"
          className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
        >
          New Password
        </label>
        <input
          id="reset-password"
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
          htmlFor="reset-confirm"
          className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#5c3a21]"
        >
          Confirm New Password
        </label>
        <input
          id="reset-confirm"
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
        SAVE NEW PASSWORD
      </PixelButton>

      <p className="pt-2 text-center text-xs text-[#6e4e37]">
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
