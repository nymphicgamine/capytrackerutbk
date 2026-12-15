import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import { FeynmanTutorClient } from "@/components/FeynmanTutorClient";
import type { FeynmanSessionRow } from "@/lib/phase3-data";

export const dynamic = "force-dynamic";

export default async function FeynmanTutorPage() {
  const data = await requireAuthenticatedBurrow();
  const supabase = await createSupabaseServerClient();

  const { data: rows, error } = await supabase
    .from("feynman_sessions")
    .select(
      "id, user_id, subtest, topic, messages, stars, summary_feedback, created_at, updated_at"
    )
    .eq("user_id", data.profile.id)
    .order("updated_at", { ascending: false })
    .limit(30);

  const schemaReady = !error;
  const initialSessions = (!error && rows ? rows : []) as FeynmanSessionRow[];

  return (
    <AppShell data={data}>
      <FeynmanTutorClient
        data={data}
        initialSessions={initialSessions}
        schemaReady={schemaReady}
      />
    </AppShell>
  );
}
