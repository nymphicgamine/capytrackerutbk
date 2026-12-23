import { redirect } from "next/navigation";
import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/admin";
import { AppShell } from "@/components/AppShell";
import {
  AdminDashboardClient,
  type AdminEventRow,
  type AdminFeedbackRow,
} from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const data = await requireAuthenticatedBurrow();

  if (data.isGuest || (!data.isAdmin && !isAdminEmail(data.email))) {
    redirect("/");
  }

  let initialEvents: AdminEventRow[] = [];
  let initialFeedback: AdminFeedbackRow[] = [];
  let schemaReady = false;

  try {
    const supabase = await createSupabaseServerClient();
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [evRes, fbRes] = await Promise.all([
      supabase
        .from("app_events")
        .select("id, user_id, event_type, route, feature_name, detail, created_at")
        .gte("created_at", sevenDaysAgo)
        .order("created_at", { ascending: false })
        .limit(500),
      supabase
        .from("user_feedback")
        .select("id, category, message, context_route, context_theme, status, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    if (!evRes.error && !fbRes.error) {
      schemaReady = true;
      initialEvents = (evRes.data ?? []) as AdminEventRow[];
      initialFeedback = (fbRes.data ?? []) as AdminFeedbackRow[];
    }
  } catch {
    // Graceful fallback before Phase 3/5 launch migration is applied
  }

  return (
    <AppShell data={data}>
      <AdminDashboardClient
        initialEvents={initialEvents}
        initialFeedback={initialFeedback}
        schemaReady={schemaReady}
      />
    </AppShell>
  );
}
