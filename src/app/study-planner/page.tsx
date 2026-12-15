import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { AppShell } from "@/components/AppShell";
import { StudyPlannerClient } from "@/components/StudyPlannerClient";

export const dynamic = "force-dynamic";

export default async function StudyPlannerPage() {
  const data = await requireAuthenticatedBurrow();

  return (
    <AppShell data={data}>
      <StudyPlannerClient
        userId={data.profile.id}
        profileTargetDate={data.profile.target_date}
      />
    </AppShell>
  );
}
