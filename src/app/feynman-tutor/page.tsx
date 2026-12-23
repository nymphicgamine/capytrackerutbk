import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildGuestFeynmanSessions } from "@/lib/guest";
import { AppShell } from "@/components/AppShell";
import { FeynmanTutorClient } from "@/components/FeynmanTutorClient";
import type { FeynmanSessionRow } from "@/lib/phase3-data";

export const dynamic = "force-dynamic";

export default async function FeynmanTutorPage({
  searchParams,
}: {
  searchParams?: Promise<{ voice?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const data = await requireAuthenticatedBurrow();

  if (data.isGuest) {
    return (
      <AppShell data={data}>
        <FeynmanTutorClient
          data={data}
          initialSessions={buildGuestFeynmanSessions()}
          schemaReady={true}
          initialVoiceMode={params.voice === "1"}
        />
      </AppShell>
    );
  }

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
        initialVoiceMode={params.voice === "1"}
      />
    </AppShell>
  );
}
