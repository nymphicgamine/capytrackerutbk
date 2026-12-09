import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import { BankMateriClient } from "@/components/BankMateriClient";
import type {
  SharedMaterialRow,
  UserSubmateriProgressRow,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BankMateriPage({
  searchParams,
}: {
  searchParams: Promise<{ playlist?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const data = await requireAuthenticatedBurrow();
  const supabase = await createSupabaseServerClient();

  const [progressRes, sharedRes] = await Promise.all([
    supabase
      .from("user_submateri_progress")
      .select(
        "id, user_id, submateri_id, playlist_id, status, custom_youtube_url, practice_correct, practice_total, next_review_date, personal_note, updated_at"
      )
      .eq("user_id", data.profile.id),
    supabase
      .from("shared_materials")
      .select(
        "id, sender_id, recipient_id, sender_name, subtest, title, summary, youtube_url, sender_note, is_read, created_at"
      )
      .eq("recipient_id", data.profile.id)
      .order("created_at", { ascending: false }),
  ]);

  const schemaReady = !progressRes.error;
  const progressRows: UserSubmateriProgressRow[] =
    !progressRes.error && progressRes.data
      ? (progressRes.data as UserSubmateriProgressRow[])
      : [];
  const sharedRows: SharedMaterialRow[] =
    !sharedRes.error && sharedRes.data
      ? (sharedRes.data as SharedMaterialRow[])
      : [];

  const senderDisplayName =
    data.profile.preferred_study_name?.trim() || data.profile.display_name;

  return (
    <AppShell data={data}>
      <BankMateriClient
        userId={data.profile.id}
        senderDisplayName={senderDisplayName}
        friends={data.friends}
        initialProgress={progressRows}
        initialSharedMaterials={sharedRows}
        schemaReady={schemaReady}
        initialPlaylist={params.playlist}
        initialTab={params.tab === "shared" ? "shared" : "curriculum"}
      />
    </AppShell>
  );
}
