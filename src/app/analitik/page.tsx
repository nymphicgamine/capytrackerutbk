import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import { AnalitikClient } from "@/components/AnalitikClient";
import type { TryoutLogRow, UserSubmateriProgressRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AnalitikPage() {
  const data = await requireAuthenticatedBurrow();
  const supabase = await createSupabaseServerClient();

  const [logsRes, progressRes] = await Promise.all([
    supabase
      .from("tryout_logs")
      .select(
        "id, user_id, title, taken_date, pu, ppu, pbm, pk, lbi, lbe, pm, target_score, average_score, created_at"
      )
      .eq("user_id", data.profile.id)
      .order("taken_date", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("user_submateri_progress")
      .select(
        "id, user_id, submateri_id, playlist_id, status, custom_youtube_url, practice_correct, practice_total, next_review_date, personal_note, updated_at"
      )
      .eq("user_id", data.profile.id),
  ]);

  const logs: TryoutLogRow[] =
    !logsRes.error && logsRes.data ? (logsRes.data as TryoutLogRow[]) : [];
  const progressRows: UserSubmateriProgressRow[] =
    !progressRes.error && progressRes.data
      ? (progressRes.data as UserSubmateriProgressRow[])
      : [];

  return (
    <AppShell data={data}>
      <AnalitikClient
        userId={data.profile.id}
        initialLogs={logs}
        progressRows={progressRows}
        schemaReady={!logsRes.error}
      />
    </AppShell>
  );
}
