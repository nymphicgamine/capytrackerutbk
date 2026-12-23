import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildGuestQuestionSources } from "@/lib/guest";
import { AppShell } from "@/components/AppShell";
import { QuestionBankClient } from "@/components/QuestionBankClient";
import type { QuestionSourceRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function QuestionBankPage() {
  const data = await requireAuthenticatedBurrow();

  if (data.isGuest) {
    const guestBank = buildGuestQuestionSources();
    return (
      <AppShell data={data}>
        <QuestionBankClient
          userId={data.profile.id}
          initialSources={guestBank.sources}
          schemaReady={true}
        />
      </AppShell>
    );
  }

  const supabase = await createSupabaseServerClient();

  const { data: rows, error } = await supabase
    .from("question_sources")
    .select(
      "id, user_id, title, subtest, source_type, file_name, raw_text, question_count, best_score, created_at, updated_at"
    )
    .eq("user_id", data.profile.id)
    .order("created_at", { ascending: false });

  const sources: QuestionSourceRow[] =
    !error && rows ? (rows as QuestionSourceRow[]) : [];

  return (
    <AppShell data={data}>
      <QuestionBankClient
        userId={data.profile.id}
        initialSources={sources}
        schemaReady={!error}
      />
    </AppShell>
  );
}
