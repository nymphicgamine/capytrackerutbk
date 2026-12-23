import { requireAuthenticatedBurrow } from "@/lib/require-burrow";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import { CapybaraShopClient } from "@/components/CapybaraShopClient";
import {
  countHabitCompletions,
  getTodayIsoLocal,
  type DailyHabitLogRow,
  type GardenPlant,
} from "@/lib/phase3-data";

export const dynamic = "force-dynamic";

// Built per request: a module-level array would freeze plantedDate at server start.
const buildDefaultPlants = (): GardenPlant[] => {
  const today = getTodayIsoLocal();
  return [
    { id: "starter-yuzu", name: "Pohon Yuzu Mini", species: "yuzu", waterCount: 0, plantedDate: today },
    { id: "starter-sunflower", name: "Bunga Matahari", species: "sunflower", waterCount: 0, plantedDate: today },
    { id: "starter-bonsai", name: "Bonsai Fokus", species: "bonsai", waterCount: 0, plantedDate: today },
  ];
};

export default async function CapybaraShopPage() {
  const data = await requireAuthenticatedBurrow();

  if (data.isGuest) {
    return (
      <AppShell data={data}>
        <CapybaraShopClient
          data={data}
          initialFur="classic_chestnut"
          initialOutfit="scarf"
          initialUnlocked={["fur:classic_chestnut", "acc:yuzu", "outfit:scarf"]}
          initialPlants={buildDefaultPlants()}
          completedHabitsTotal={7}
          schemaReady={true}
        />
      </AppShell>
    );
  }

  const supabase = await createSupabaseServerClient();

  const [extRes, habitRes] = await Promise.all([
    supabase
      .from("capybara_state")
      .select("equipped_fur, equipped_outfit, unlocked_items, garden_plants")
      .eq("user_id", data.profile.id)
      .maybeSingle<{
        equipped_fur: string | null;
        equipped_outfit: string | null;
        unlocked_items: string[] | null;
        garden_plants: unknown;
      }>(),
    supabase
      .from("daily_habit_logs")
      .select(
        "user_id, log_date, study_minutes, obat_fokus_done, english_breakfast_done, balon_helium_done, anak_tangga_stage, anak_tangga_done"
      )
      .eq("user_id", data.profile.id)
      .order("log_date", { ascending: false })
      .limit(90),
  ]);

  const schemaReady = !extRes.error;
  const initialFur = extRes.data?.equipped_fur || "classic_chestnut";
  const initialOutfit = extRes.data?.equipped_outfit ?? null;
  const initialUnlocked =
    Array.isArray(extRes.data?.unlocked_items) && extRes.data.unlocked_items.length > 0
      ? extRes.data.unlocked_items
      : ["fur:classic_chestnut", "acc:yuzu"];

  const rawPlants = extRes.data?.garden_plants;
  const initialPlants: GardenPlant[] =
    Array.isArray(rawPlants) && rawPlants.length > 0
      ? (rawPlants as GardenPlant[])
      : buildDefaultPlants();

  const habitRows = (!habitRes.error && habitRes.data ? habitRes.data : []) as DailyHabitLogRow[];
  const completedHabitsTotal = habitRows.reduce(
    (sum, row) => sum + countHabitCompletions(row),
    0
  );

  return (
    <AppShell data={data}>
      <CapybaraShopClient
        data={data}
        initialFur={initialFur}
        initialOutfit={initialOutfit}
        initialUnlocked={initialUnlocked}
        initialPlants={initialPlants}
        completedHabitsTotal={completedHabitsTotal}
        schemaReady={schemaReady}
      />
    </AppShell>
  );
}
