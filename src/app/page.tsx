import { redirect } from "next/navigation";
import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildGuestCabinMessages } from "@/lib/guest";
import { AppShell } from "@/components/AppShell";
import { BurrowRoom } from "@/components/BurrowRoom";
import type {
  ChatMessageRow,
  QuestionSourceRow,
  UserSubmateriProgressRow,
} from "@/lib/types";
import { countHabitCompletions, getTodayIsoLocal, type DailyHabitLogRow } from "@/lib/phase3-data";

export const dynamic = "force-dynamic";

export default async function BurrowHomePage({
  searchParams,
}: {
  searchParams?: Promise<{ guide?: string; friends?: string }>;
}) {
  const params = (await searchParams) ?? {};
  const data = await requireAuthenticatedBurrow();

  if (!data.profile.onboarding_completed) {
    redirect("/onboarding");
  }

  let initialCabinMessages: ChatMessageRow[] = [];
  let initialPrivateMessages: ChatMessageRow[] = [];
  let userSources: QuestionSourceRow[] = [];
  const submateriProgress: Record<string, UserSubmateriProgressRow> = {};
  let chatSchemaReady = false;
  let todayHabitsDone = 0;
  let todayStudyMinutes = 0;

  if (data.isGuest) {
    chatSchemaReady = true;
    initialCabinMessages = buildGuestCabinMessages();
    todayHabitsDone = 2;
    todayStudyMinutes = 35;
  } else {
    try {
    const supabase = await createSupabaseServerClient();
    const todayIso = getTodayIsoLocal();
    const cabinCutoffIso = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const [cabinRes, dmRes, sourcesRes, progressRes, habitRes] = await Promise.all([
      supabase
        .from("cabin_messages")
        .select("*")
        .gte("created_at", cabinCutoffIso)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("private_messages")
        .select("*")
        .or(`sender_id.eq.${data.profile.id},recipient_id.eq.${data.profile.id}`)
        .order("created_at", { ascending: true })
        .limit(60),
      supabase
        .from("question_sources")
        .select("*")
        .eq("user_id", data.profile.id)
        .order("created_at", { ascending: false })
        .limit(30),
      supabase
        .from("user_submateri_progress")
        .select("*")
        .eq("user_id", data.profile.id),
      supabase
        .from("daily_habit_logs")
        .select("obat_fokus_done, english_breakfast_done, balon_helium_done, anak_tangga_done, study_minutes")
        .eq("user_id", data.profile.id)
        .eq("log_date", todayIso)
        .maybeSingle<DailyHabitLogRow>(),
    ]);

    if (!cabinRes.error && !dmRes.error) {
      chatSchemaReady = true;
      initialCabinMessages = ((cabinRes.data ?? []) as ChatMessageRow[]).reverse();
      initialPrivateMessages = (dmRes.data ?? []) as ChatMessageRow[];
    }

    if (!sourcesRes.error && sourcesRes.data) {
      userSources = sourcesRes.data as QuestionSourceRow[];
    }

    if (!progressRes.error && progressRes.data) {
      for (const row of progressRes.data as UserSubmateriProgressRow[]) {
        submateriProgress[row.submateri_id] = row;
      }
    }

    if (!habitRes.error && habitRes.data) {
      todayHabitsDone = countHabitCompletions(habitRes.data);
      todayStudyMinutes = habitRes.data.study_minutes ?? 0;
    }
    } catch {
      // Graceful fallback before phase2_complete_migration.sql is applied
    }
  }

  return (
    <AppShell data={data}>
      <BurrowRoom
        data={data}
        initialCabinMessages={initialCabinMessages}
        initialPrivateMessages={initialPrivateMessages}
        userSources={userSources}
        submateriProgress={submateriProgress}
        chatSchemaReady={chatSchemaReady}
        todayHabitsDone={todayHabitsDone}
        todayStudyMinutes={todayStudyMinutes}
        showGuideInitially={params.guide === "1"}
        openFriendsInitially={params.friends === "1"}
      />
    </AppShell>
  );
}
