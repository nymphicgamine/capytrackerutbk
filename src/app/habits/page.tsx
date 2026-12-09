import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { AppShell } from "@/components/AppShell";
import { PhasePlaceholder } from "@/components/PhasePlaceholder";

export const dynamic = "force-dynamic";

export default async function HabitsPage() {
  const data = await requireAuthenticatedBurrow();
  return (
    <AppShell data={data}>
      <PhasePlaceholder
        icon="leaf"
        title="DAILY STUDY HABITS"
        phaseBadge="PHASE 2 PLACEHOLDER"
        summary="Your mossy habit calendar and cozy Pomodoro hearth timer will live in this corner."
        upcomingFeatures={[
          "Cozy Pomodoro focus timer linked to your Daily Study Target",
          "Customizable daily UTBK study habit checklist",
          "Automatic daily streak preservation and bonus coins",
        ]}
      />
    </AppShell>
  );
}
