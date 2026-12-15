import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  getUsernameCooldownStatus,
  normalizeUsername,
  validateUsername,
} from "@/lib/username";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { ok: false, error: "Sesi login diperlukan." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { ok: false, error: "Payload JSON tidak valid." },
        { status: 400 }
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const validation = validateUsername(String(body.username ?? ""));
  if (!validation.ok) {
    return NextResponse.json(
      { ok: false, error: validation.error },
      { status: 400 }
    );
  }
  const desired = validation.username;

  // Read current username & cooldown timestamp
  const currentRes = await supabase
    .from("profiles")
    .select("username, username_updated_at, display_name")
    .eq("id", user.id)
    .maybeSingle<{
      username: string | null;
      username_updated_at: string | null;
      display_name: string;
    }>();

  if (currentRes.error) {
    // Graceful fallback before supabase/phase3_5_launch_migration.sql is executed
    if (/column .*username|schema cache/i.test(currentRes.error.message)) {
      const fallbackUpd = await supabase
        .from("profiles")
        .update({
          display_name: desired,
          preferred_study_name: null,
        })
        .eq("id", user.id);

      if (fallbackUpd.error) {
        return NextResponse.json(
          { ok: false, error: fallbackUpd.error.message },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        username: desired,
        migrationPending: true,
        message:
          "Username diperbarui (jalankan supabase/phase3_5_launch_migration.sql untuk mengaktifkan kunci unik & cooldown 7 hari di DB).",
      });
    }

    return NextResponse.json(
      { ok: false, error: currentRes.error.message },
      { status: 500 }
    );
  }

  const currentUsername = normalizeUsername(
    currentRes.data?.username || currentRes.data?.display_name || ""
  );

  // Saving the exact same username does not consume the 7-day cooldown
  if (currentUsername === desired && currentRes.data?.username === desired) {
    return NextResponse.json({
      ok: true,
      unchanged: true,
      username: desired,
      usernameUpdatedAt: currentRes.data?.username_updated_at ?? null,
    });
  }

  const cooldown = getUsernameCooldownStatus(
    currentRes.data?.username_updated_at ?? null
  );
  if (cooldown.locked) {
    return NextResponse.json(
      {
        ok: false,
        error: cooldown.statusText,
        cooldown,
      },
      { status: 429 }
    );
  }

  const nowIso = new Date().toISOString();
  const { data: updated, error: updateErr } = await supabase
    .from("profiles")
    .update({
      username: desired,
      username_updated_at: nowIso,
      display_name: desired,
      preferred_study_name: null,
    })
    .eq("id", user.id)
    .select("username, username_updated_at")
    .single<{ username: string; username_updated_at: string }>();

  if (updateErr) {
    if (
      updateErr.code === "23505" ||
      /duplicate key|idx_profiles_username_lower|unique/i.test(updateErr.message)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error: `Username "@${desired}" sudah dipakai pengguna lain. Pilih username lain.`,
        },
        { status: 409 }
      );
    }
    if (/7 hari|cooldown/i.test(updateErr.message)) {
      return NextResponse.json(
        { ok: false, error: updateErr.message },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { ok: false, error: updateErr.message },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    username: updated?.username ?? desired,
    usernameUpdatedAt: updated?.username_updated_at ?? nowIso,
    message: `Username "@${desired}" tersimpan! Perubahan berikutnya dapat dilakukan dalam 7 hari.`,
  });
}
