import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import {
  DEFAULT_PLANNER_CONFIG,
  StudyPlannerClient,
} from "@/components/StudyPlannerClient";
import type { PlannedSession, PlannerConfig } from "@/lib/planner";
import type { UnderstandingLevel } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function StudyPlannerPage() {
  const data = await requireAuthenticatedBurrow();
  const supabase = await createSupabaseServerClient();

  const [planRes, progressRes] = await Promise.all([
    supabase
      .from("study_plans")
      .select("config, sessions")
      .eq("user_id", data.profile.id)
      .maybeSingle<{ config: PlannerConfig; sessions: PlannedSession[] }>(),
    supabase
      .from("user_submateri_progress")
      .select("submateri_id, status")
      .eq("user_id", data.profile.id),
  ]);

  const statusMap: Record<string, UnderstandingLevel> = {};
  if (!progressRes.error && progressRes.data) {
    for (const row of progressRes.data as {
      submateri_id: string;
      status: UnderstandingLevel;
    }[]) {
      statusMap[row.submateri_id] = row.status;
    }
  }

  const savedConfig =
    !planRes.error && planRes.data?.config && planRes.data.config.sessionDurationMins
      ? planRes.data.config
      : DEFAULT_PLANNER_CONFIG;
  const savedSessions =
    !planRes.error && Array.isArray(planRes.data?.sessions)
      ? planRes.data.sessions
      : [];

  return (
    <AppShell data={data}>
      <StudyPlannerClient
        userId={data.profile.id}
        initialConfig={savedConfig}
        initialSessions={savedSessions}
        statusBySubmateriId={statusMap}
        schemaReady={!planRes.error}
      />
    </AppShell>
  );
}
