import { redirect } from "next/navigation";
import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { OnboardingForm } from "./OnboardingForm";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const data = await requireAuthenticatedBurrow();
  if (data.isGuest) {
    redirect("/");
  }

  return <OnboardingForm profile={data.profile} />;
}
