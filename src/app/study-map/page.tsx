import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { AppShell } from "@/components/AppShell";
import { StudyMapClient } from "@/components/StudyMapClient";
import { UtbkDashboardPanel } from "@/components/UtbkDashboardPanel";

export const dynamic = "force-dynamic";

export default async function StudyMapPage() {
  const data = await requireAuthenticatedBurrow();

  return (
    <AppShell data={data}>
      <div className="space-y-5">
        <UtbkDashboardPanel
          userId={data.profile.id}
          profileTargetDate={data.profile.target_date}
          dailyStudyMins={data.profile.daily_study_target_mins}
        />
        <StudyMapClient
          userId={data.profile.id}
          profileTargetDate={data.profile.target_date}
        />
      </div>
    </AppShell>
  );
}
