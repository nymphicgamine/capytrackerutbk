import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { AppShell } from "@/components/AppShell";
import { SettingsForm } from "./SettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const data = await requireAuthenticatedBurrow();

  return (
    <AppShell data={data}>
      <SettingsForm data={data} />
    </AppShell>
  );
}
