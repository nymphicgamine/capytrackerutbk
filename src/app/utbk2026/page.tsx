import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { AppShell } from "@/components/AppShell";
import { Utbk2026MasterHub } from "@/components/Utbk2026MasterHub";

export const dynamic = "force-dynamic";

export default async function Utbk2026Page() {
  const data = await requireAuthenticatedBurrow();

  return (
    <AppShell data={data}>
      <Utbk2026MasterHub
        userId={data.profile.id}
        profileTargetDate={data.profile.target_date}
        dailyStudyMins={data.profile.daily_study_target_mins}
      />
    </AppShell>
  );
}
