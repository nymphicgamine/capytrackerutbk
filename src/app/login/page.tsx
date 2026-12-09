import { AuthFrame } from "@/components/AuthFrame";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <AuthFrame title="SIGN IN" supabaseConfigured={configured}>
      <LoginForm
        supabaseConfigured={configured}
        nextPath={params.next}
        initialError={params.error}
      />
    </AuthFrame>
  );
}
