import { AuthFrame } from "@/components/AuthFrame";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ResetPasswordForm } from "./ResetPasswordForm";

export const dynamic = "force-dynamic";

export default function ResetPasswordPage() {
  const configured = isSupabaseConfigured();

  return (
    <AuthFrame title="SET NEW PASSWORD" supabaseConfigured={configured}>
      <ResetPasswordForm supabaseConfigured={configured} />
    </AuthFrame>
  );
}
