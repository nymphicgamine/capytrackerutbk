import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { AppShell } from "@/components/AppShell";
import { AnalitikClient } from "@/components/AnalitikClient";

export const dynamic = "force-dynamic";

export default async function AnalitikPage() {
  const data = await requireAuthenticatedBurrow();

  return (
    <AppShell data={data}>
      <AnalitikClient
        userId={data.profile.id}
        profileTargetDate={data.profile.target_date}
      />
    </AppShell>
  );
}
