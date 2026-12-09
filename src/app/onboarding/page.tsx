import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { OnboardingForm } from "./OnboardingForm";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const { profile } = await requireAuthenticatedBurrow();

  return <OnboardingForm profile={profile} />;
}
