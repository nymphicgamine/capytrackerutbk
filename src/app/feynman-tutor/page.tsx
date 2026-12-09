import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { AppShell } from "@/components/AppShell";
import { PhasePlaceholder } from "@/components/PhasePlaceholder";

export const dynamic = "force-dynamic";

export default async function FeynmanTutorPage() {
  const data = await requireAuthenticatedBurrow();
  return (
    <AppShell data={data}>
      <PhasePlaceholder
        icon="mic"
        title="FEYNMAN AI TUTOR — TEXT & VOICE"
        phaseBadge="PHASE 4 PLACEHOLDER"
        summary="Soon your curious Capybara buddy will listen as you explain UTBK concepts in your own words."
        upcomingFeatures={[
          "Text & voice Feynman sessions where you teach your Capybara",
          "Gentle follow-up questions exposing hidden knowledge gaps",
          "Clarity score and targeted recap notes",
        ]}
      />
    </AppShell>
  );
}
