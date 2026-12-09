import { AuthFrame } from "@/components/AuthFrame";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { SignupForm } from "./SignupForm";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  const configured = isSupabaseConfigured();

  return (
    <AuthFrame title="NEW ADVENTURER" supabaseConfigured={configured}>
      <SignupForm supabaseConfigured={configured} />
    </AuthFrame>
  );
}
