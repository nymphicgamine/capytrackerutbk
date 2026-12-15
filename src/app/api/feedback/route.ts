import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const maxDuration = 60;

const VALID_CATEGORIES = new Set(["bug", "fitur", "ui", "lainnya"]);
// shortcut: in-memory per-user rate limit resets on cold start; move to Redis/Upstash at high traffic.
const recentHits = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 3;

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const prev = (recentHits.get(userId) ?? []).filter((ts) => now - ts < WINDOW_MS);
  if (prev.length >= MAX_PER_WINDOW) {
    recentHits.set(userId, prev);
    return true;
  }
  prev.push(now);
  recentHits.set(userId, prev);
  return false;
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Supabase belum dikonfigurasi." }, { status: 500 });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ ok: false, error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  if (isRateLimited(user.id)) {
    return NextResponse.json(
      { ok: false, error: "Terlalu banyak kiriman. Tunggu 1 menit sebelum mengirim masukan lagi." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Format data tidak valid." }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Format JSON tidak valid." }, { status: 400 });
  }

  const rawCategory = String(body.category ?? "lainnya").trim().toLowerCase();
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "lainnya";
  const message = String(body.message ?? "").trim().slice(0, 1000);
  if (message.length < 5) {
    return NextResponse.json(
      { ok: false, error: "Tulis masukan minimal 5 karakter ya." },
      { status: 400 }
    );
  }

  const contextRoute =
    typeof body.contextRoute === "string" ? body.contextRoute.trim().slice(0, 80) : null;
  const contextTheme =
    typeof body.contextTheme === "string" ? body.contextTheme.trim().slice(0, 30) : null;

  const { error } = await supabase.from("user_feedback").insert({
    user_id: user.id,
    category,
    message,
    context_route: contextRoute || null,
    context_theme: contextTheme || null,
    status: "open",
  });

  if (error) {
    if (/relation|does not exist|schema cache/i.test(error.message)) {
      return NextResponse.json({
        ok: true,
        stored: "fallback",
        message: "Laporan diterima (jalankan supabase/phase3_5_launch_migration.sql agar tersimpan permanen di inbox /admin).",
      });
    }
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    stored: "supabase",
    message: "Terima kasih! Kritik & saranmu sudah masuk ke tim CAPYTRACKER.",
  });
}
