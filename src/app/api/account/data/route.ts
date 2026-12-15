import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const maxDuration = 60;

export async function GET() {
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

  const tables = [
    ["profiles", "id"],
    ["user_progression", "user_id"],
    ["capybara_state", "user_id"],
    ["study_plans", "user_id"],
    ["daily_habit_logs", "user_id"],
    ["user_vocabulary", "user_id"],
    ["feynman_sessions", "user_id"],
    ["tryout_logs", "user_id"],
    ["user_feedback", "user_id"],
  ] as const;

  const exported: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    accountId: user.id,
  };

  await Promise.all(
    tables.map(async ([table, col]) => {
      try {
        const { data } = await supabase.from(table).select("*").eq(col, user.id);
        exported[table] = data ?? [];
      } catch {
        exported[table] = [];
      }
    })
  );

  return NextResponse.json({ ok: true, data: exported });
}

export async function DELETE(request: NextRequest) {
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

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    body = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return NextResponse.json({ ok: false, error: "Body JSON tidak valid." }, { status: 400 });
  }

  if (String(body.confirmation ?? "").trim() !== "HAPUS DATA SAYA") {
    return NextResponse.json(
      { ok: false, error: 'Ketik persis "HAPUS DATA SAYA" untuk mengonfirmasi.' },
      { status: 400 }
    );
  }

  // Delete all RLS-owned study data rows for this user
  const ownedTables = [
    "daily_habit_logs",
    "user_vocabulary",
    "feynman_sessions",
    "tryout_logs",
    "study_plans",
    "user_submateri_progress",
    "generated_questions",
    "question_sources",
    "app_events",
  ];

  await Promise.all(
    ownedTables.map(async (table) => {
      try {
        await supabase.from(table).delete().eq("user_id", user.id);
      } catch {
        // Ignore tables not yet migrated
      }
    })
  );

  try {
    await supabase
      .from("user_progression")
      .update({ level: 1, xp: 0, coins: 0, streak: 0, last_study_date: null })
      .eq("user_id", user.id);
  } catch {
    // Ignore
  }

  return NextResponse.json({
    ok: true,
    message: "Seluruh data belajar akunmu sudah dihapus bersih.",
  });
}
