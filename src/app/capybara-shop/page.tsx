import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { AppShell } from "@/components/AppShell";
import { PhasePlaceholder } from "@/components/PhasePlaceholder";

export const dynamic = "force-dynamic";

export default async function CapybaraShopPage() {
  const data = await requireAuthenticatedBurrow();
  return (
    <AppShell data={data}>
      <PhasePlaceholder
        icon="gift"
        title="MY CAPYBARA & BLIND BOX SHOP"
        phaseBadge="PHASE 5 PLACEHOLDER"
        summary="Your wooden keepsake chest is ready for cozy hats, burrow furniture, and Blind Box surprises."
        upcomingFeatures={[
          "Spend study coins on cozy Blind Box accessories and furniture",
          "Equip hats, scarves, and desk lamps in The Burrow",
          "Feed and care for your personal Capybara companion",
        ]}
      />
    </AppShell>
  );
}
