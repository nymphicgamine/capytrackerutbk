import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildGuestHabitData } from "@/lib/guest";
import { AppShell } from "@/components/AppShell";
import { HabitsClient } from "@/components/HabitsClient";
import type { DailyHabitLogRow, UserVocabularyRow } from "@/lib/phase3-data";
import type { SubtestShareStat } from "@/components/PixelShareModal";

export const dynamic = "force-dynamic";

export default async function HabitsPage() {
  const data = await requireAuthenticatedBurrow();

  if (data.isGuest) {
    const guestHabits = buildGuestHabitData();
    const guestStats: SubtestShareStat[] = [
      { code: "PU", pct: 76 },
      { code: "PPU", pct: 68 },
      { code: "PBM", pct: 72 },
      { code: "PK", pct: 64 },
      { code: "LBI", pct: 78 },
      { code: "LBE", pct: 80 },
      { code: "PM", pct: 62 },
    ];
    return (
      <AppShell data={data}>
        <HabitsClient
          data={data}
          initialLogs={guestHabits.logs}
          initialVocab={guestHabits.vocab}
          schemaReady={true}
          subtestStats={guestStats}
        />
      </AppShell>
    );
  }

  const supabase = await createSupabaseServerClient();

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const sinceIso = thirtyDaysAgo.toISOString().slice(0, 10);

  const [logsRes, vocabRes, tryoutRes] = await Promise.all([
    supabase
      .from("daily_habit_logs")
      .select(
        "id, user_id, log_date, study_minutes, obat_fokus_done, english_breakfast_done, balon_helium_done, anak_tangga_stage, anak_tangga_done, updated_at"
      )
      .eq("user_id", data.profile.id)
      .gte("log_date", sinceIso)
      .order("log_date", { ascending: false }),
    supabase
      .from("user_vocabulary")
      .select("id, user_id, word, meaning, example_note, mastered, created_at")
      .eq("user_id", data.profile.id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("tryout_logs")
      .select("pu, ppu, pbm, pk, lbi, lbe, pm")
      .eq("user_id", data.profile.id)
      .order("taken_date", { ascending: false })
      .limit(1)
      .maybeSingle<{
        pu: number;
        ppu: number;
        pbm: number;
        pk: number;
        lbi: number;
        lbe: number;
        pm: number;
      }>(),
  ]);

  const schemaReady = !logsRes.error && !vocabRes.error;
  const initialLogs = (!logsRes.error && logsRes.data ? logsRes.data : []) as DailyHabitLogRow[];
  const initialVocab = (!vocabRes.error && vocabRes.data ? vocabRes.data : []) as UserVocabularyRow[];

  const latestTo = !tryoutRes.error ? tryoutRes.data : null;
  const subtestStats: SubtestShareStat[] = [
    { code: "PU", pct: latestTo ? Math.round(latestTo.pu / 10) : 0 },
    { code: "PPU", pct: latestTo ? Math.round(latestTo.ppu / 10) : 0 },
    { code: "PBM", pct: latestTo ? Math.round(latestTo.pbm / 10) : 0 },
    { code: "PK", pct: latestTo ? Math.round(latestTo.pk / 10) : 0 },
    { code: "LBI", pct: latestTo ? Math.round(latestTo.lbi / 10) : 0 },
    { code: "LBE", pct: latestTo ? Math.round(latestTo.lbe / 10) : 0 },
    { code: "PM", pct: latestTo ? Math.round(latestTo.pm / 10) : 0 },
  ];

  return (
    <AppShell data={data}>
      <HabitsClient
        data={data}
        initialLogs={initialLogs}
        initialVocab={initialVocab}
        schemaReady={schemaReady}
        subtestStats={subtestStats}
      />
    </AppShell>
  );
}
