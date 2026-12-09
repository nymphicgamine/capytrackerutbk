import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import { StudyMapClient } from "@/components/StudyMapClient";
import type { UserSubmateriProgressRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function StudyMapPage() {
  const data = await requireAuthenticatedBurrow();
  const supabase = await createSupabaseServerClient();

  const { data: rows, error } = await supabase
    .from("user_submateri_progress")
    .select(
      "id, user_id, submateri_id, playlist_id, status, custom_youtube_url, practice_correct, practice_total, next_review_date, personal_note, updated_at"
    )
    .eq("user_id", data.profile.id);

  const progressRows: UserSubmateriProgressRow[] =
    !error && rows ? (rows as UserSubmateriProgressRow[]) : [];

  return (
    <AppShell data={data}>
      <StudyMapClient progressRows={progressRows} />
    </AppShell>
  );
}
