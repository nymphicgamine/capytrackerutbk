import { AuthFrame } from "@/components/AuthFrame";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  const configured = isSupabaseConfigured();

  return (
    <AuthFrame title="FORGOT PASSWORD" supabaseConfigured={configured}>
      <ForgotPasswordForm supabaseConfigured={configured} />
    </AuthFrame>
  );
}
