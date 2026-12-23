import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildGuestSharedMaterials } from "@/lib/guest";
import { AppShell } from "@/components/AppShell";
import { BankMateriClient } from "@/components/BankMateriClient";
import { resolveProfileUsername } from "@/lib/username";
import type { SharedMaterialRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; review?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const data = await requireAuthenticatedBurrow();

  let sharedRows: SharedMaterialRow[] = [];
  if (data.isGuest) {
    sharedRows = buildGuestSharedMaterials();
  } else {
    const supabase = await createSupabaseServerClient();
    const { data: sharedData, error: sharedError } = await supabase
      .from("shared_materials")
      .select(
        "id, sender_id, recipient_id, sender_name, subtest, title, summary, youtube_url, sender_note, is_read, created_at"
      )
      .eq("recipient_id", data.profile.id)
      .order("created_at", { ascending: false });

    sharedRows =
      !sharedError && sharedData ? (sharedData as SharedMaterialRow[]) : [];
  }

  const senderDisplayName = resolveProfileUsername(data.profile);

  return (
    <AppShell data={data}>
      <BankMateriClient
        userId={data.profile.id}
        profileTargetDate={data.profile.target_date}
        senderDisplayName={senderDisplayName}
        friends={data.friends}
        initialSharedMaterials={sharedRows}
        initialSection={params.section}
        initialReviewOnly={params.review === "1"}
        initialTab={params.tab === "shared" ? "shared" : "curriculum"}
      />
    </AppShell>
  );
}
