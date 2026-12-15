"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Coins,
  Gift,
  Lock,
  Pencil,
  Plus,
  Shirt,
  Sparkles,
  Sprout,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  BLIND_BOX_TIERS,
  CAPY_COSMETICS,
  getPlantStage,
  getTodayIsoLocal,
  rollBlindBox,
  type BlindBoxTier,
  type CapyCosmeticItem,
  type CosmeticCategory,
  type GardenPlant,
  type PlantStage,
} from "@/lib/phase3-data";
import type { BurrowData } from "@/lib/types";
import { useComfortPrefs } from "@/lib/useUtbkTrackerStore";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelModal,
  useToast,
} from "./ui/PixelUI";

const PLANT_SPECIES: Array<{
  id: GardenPlant["species"];
  label: string;
  bloomColor: string;
}> = [
  { id: "yuzu", label: "Pohon Yuzu Mini", bloomColor: "#ff8c42" },
  { id: "sunflower", label: "Bunga Matahari", bloomColor: "#e9a825" },
  { id: "lavender", label: "Lavender Tenang", bloomColor: "#8b5cf6" },
  { id: "tulip", label: "Tulip Merah", bloomColor: "#c84b31" },
  { id: "monstera", label: "Monstera Burrow", bloomColor: "#3a7d44" },
  { id: "bonsai", label: "Bonsai Fokus", bloomColor: "#2e7d32" },
];

const RARITY_META: Record<
  CapyCosmeticItem["rarity"],
  { label: string; tone: "wood" | "sky" | "amber" }
> = {
  common: { label: "UMUM", tone: "wood" },
  rare: { label: "LANGKA", tone: "sky" },
  epic: { label: "EPIK", tone: "amber" },
};

function PixelPlantSvg({
  stage,
  bloomColor,
}: {
  stage: PlantStage;
  bloomColor: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="pixel-art-svg h-16 w-16"
      role="img"
      aria-label={`Tanaman tahap ${stage}`}
    >
      {/* Terracotta Pot */}
      <rect x="4" y="10" width="8" height="2" fill="#d97724" />
      <rect x="5" y="12" width="6" height="3" fill="#b85d19" />
      <rect x="5" y="10" width="6" height="1" fill="#5c3a21" />

      {stage === "benih" && (
        <>
          <rect x="7" y="9" width="2" height="1" fill="#8c583a" />
          <rect x="7" y="8" width="1" height="1" fill="#6eb378" />
        </>
      )}

      {stage === "tunas" && (
        <>
          <rect x="7" y="6" width="2" height="4" fill="#3a7d44" />
          <rect x="5" y="6" width="2" height="2" fill="#6eb378" />
          <rect x="9" y="5" width="2" height="2" fill="#6eb378" />
        </>
      )}

      {stage === "mekar" && (
        <>
          <rect x="7" y="5" width="2" height="5" fill="#3a7d44" />
          <rect x="4" y="7" width="3" height="2" fill="#6eb378" />
          <rect x="9" y="7" width="3" height="2" fill="#6eb378" />
          {/* Blossom */}
          <rect x="6" y="2" width="4" height="4" fill={bloomColor} />
          <rect x="5" y="3" width="6" height="2" fill={bloomColor} />
          <rect x="7" y="3" width="2" height="2" fill="#fffdf9" />
        </>
      )}
    </svg>
  );
}

export function CapybaraShopClient({
  data,
  initialFur,
  initialOutfit,
  initialUnlocked,
  initialPlants,
  completedHabitsTotal,
  schemaReady,
}: {
  data: BurrowData;
  initialFur: string;
  initialOutfit: string | null;
  initialUnlocked: string[];
  initialPlants: GardenPlant[];
  completedHabitsTotal: number;
  schemaReady: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const { prefs } = useComfortPrefs();
  const userId = data.profile.id;

  const [coins, setCoins] = useState(data.progression.coins);
  const [capyName, setCapyName] = useState(data.capybara.capybara_name);
  const [nameInput, setNameInput] = useState(data.capybara.capybara_name);
  const [savingName, setSavingName] = useState(false);

  const [fur, setFur] = useState(initialFur);
  const [outfit, setOutfit] = useState<string | null>(initialOutfit);
  const [accessory, setAccessory] = useState<string | null>(
    data.capybara.equipped_accessory ?? "yuzu"
  );
  const [unlocked, setUnlocked] = useState<string[]>(initialUnlocked);
  const [activeTab, setActiveTab] = useState<CosmeticCategory>("fur");

  const [plants, setPlants] = useState<GardenPlant[]>(initialPlants);
  const [dbReady, setDbReady] = useState(schemaReady);

  // Blind Box opening animation & reveal modal state
  const [shakingTier, setShakingTier] = useState<BlindBoxTier["id"] | null>(null);
  const [revealResult, setRevealResult] = useState<{
    tier: BlindBoxTier;
    item: CapyCosmeticItem;
    isDuplicate: boolean;
    refundCoins: number;
  } | null>(null);

  const unlockedSet = useMemo(() => new Set(unlocked), [unlocked]);
  const visibleCosmetics = useMemo(
    () => CAPY_COSMETICS.filter((c) => c.category === activeTab),
    [activeTab]
  );

  async function saveCapybaraRow(patch: Record<string, unknown>) {
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("capybara_state")
      .update(patch)
      .eq("user_id", userId);
    if (error) {
      setDbReady(false);
      pushToast(
        "Kolom Fase 3 belum ada di Supabase. Jalankan supabase/phase3_migration.sql.",
        "info"
      );
      return false;
    }
    return true;
  }

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 24);
    if (!cleaned) {
      pushToast("Nama Capybara tidak boleh kosong.", "info");
      return;
    }
    setSavingName(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("capybara_state")
        .update({ capybara_name: cleaned })
        .eq("user_id", userId);
      if (error) {
        pushToast(error.message, "error");
        return;
      }
      setCapyName(cleaned);
      pushToast(`Nama Capybara diubah menjadi "${cleaned}".`, "success");
      router.refresh();
    } finally {
      setSavingName(false);
    }
  }

  async function handleEquip(item: CapyCosmeticItem) {
    if (!unlockedSet.has(item.id)) {
      pushToast("Item masih terkunci. Buka Blind Box untuk mendapatkannya!", "info");
      return;
    }

    if (item.category === "fur") {
      setFur(item.code);
      if (dbReady) await saveCapybaraRow({ equipped_fur: item.code });
    } else if (item.category === "outfit") {
      const next = outfit === item.code ? null : item.code;
      setOutfit(next);
      if (dbReady) await saveCapybaraRow({ equipped_outfit: next });
    } else {
      const next = accessory === item.code ? "none" : item.code;
      setAccessory(next);
      await saveCapybaraRow({ equipped_accessory: next });
    }
    pushToast(`${item.name} dipakai oleh ${capyName}!`, "success");
    router.refresh();
  }

  async function handleOpenBlindBox(tier: BlindBoxTier) {
    if (shakingTier) return;
    if (coins < tier.cost) {
      pushToast(
        `Koin tidak cukup! Butuh ${tier.cost}c, koinmu saat ini ${coins}c.`,
        "error"
      );
      return;
    }

    setShakingTier(tier.id);
    window.setTimeout(async () => {
      try {
        const result = rollBlindBox(tier, unlocked);
        const nextCoins = coins - tier.cost + result.refundCoins;
        const nextUnlocked = result.isDuplicate
          ? unlocked
          : [...unlocked, result.item.id];

        const supabase = createSupabaseBrowserClient();
        // Verify latest server coins before deducting
        const { data: progRow } = await supabase
          .from("user_progression")
          .select("coins")
          .eq("user_id", userId)
          .single<{ coins: number }>();

        if (progRow && progRow.coins < tier.cost) {
          pushToast("Koin terbaru tidak mencukupi.", "error");
          setCoins(progRow.coins);
          return;
        }

        const serverNextCoins = (progRow ? progRow.coins : coins) - tier.cost + result.refundCoins;
        const { error: coinErr } = await supabase
          .from("user_progression")
          .update({ coins: serverNextCoins })
          .eq("user_id", userId);

        if (coinErr) {
          pushToast(coinErr.message, "error");
          return;
        }

        setCoins(serverNextCoins);
        setUnlocked(nextUnlocked);
        if (dbReady && !result.isDuplicate) {
          await saveCapybaraRow({ unlocked_items: nextUnlocked });
        }

        setRevealResult({ tier, ...result });
        pushToast(
          result.isDuplicate
            ? `Duplikat! +${result.refundCoins} Koin Refund (${result.item.name})`
            : `Item Baru Terbuka: ${result.item.name}!`,
          "success"
        );
        router.refresh();
      } finally {
        setShakingTier(null);
      }
    }, prefs.reducedMotion ? 80 : 650);
  }

  async function handlePlantSeed() {
    if (plants.length >= 6) {
      pushToast("Kebun sudah penuh (maksimal 6 pot tanaman).", "info");
      return;
    }
    const spec = PLANT_SPECIES[plants.length % PLANT_SPECIES.length];
    const newPlant: GardenPlant = {
      id: `plant-${Date.now()}`,
      name: spec.label,
      species: spec.id,
      waterCount: 0,
      plantedDate: getTodayIsoLocal(),
    };
    const nextPlants = [...plants, newPlant];
    setPlants(nextPlants);
    if (dbReady) {
      await saveCapybaraRow({ garden_plants: nextPlants });
    }
    pushToast(`Benih ${spec.label} berhasil ditanam!`, "success");
  }

  // Distribute completed daily habits across potted plants so habits visibly grow the garden
  const plantsWithGrowth = useMemo(() => {
    let remainingWater = completedHabitsTotal;
    return plants.map((p) => {
      const effectiveWater = Math.min(4, p.waterCount + Math.max(0, remainingWater));
      remainingWater = Math.max(0, remainingWater - (4 - p.waterCount));
      return {
        ...p,
        effectiveWater,
        stage: getPlantStage(effectiveWater),
      };
    });
  }, [plants, completedHabitsTotal]);

  return (
    <div className="space-y-5 rpg-appear">
      {/* Header Card */}
      <PixelCard
        title="CAPYBARA, TOKO BLIND BOX & KEBUN TUMBUH"
        subtitle="Dandani Capybara kesayanganmu, buka kotak kejutan dengan Koin Belajar, dan tumbuhkan kebun dari kebiasaan harian."
        badge={
          <PixelBadge tone="amber">
            <Coins className="h-3.5 w-3.5" />
            {coins} KOIN
          </PixelBadge>
        }
      >
        {!dbReady && (
          <div className="border-2 border-[#D97724] bg-[#FAF3E6] px-3 py-2 text-xs text-[#2D1B10]">
            Kolom kustomisasi Fase 3 belum aktif di Supabase. Jalankan{" "}
            <code className="font-mono font-bold">supabase/phase3_migration.sql</code>{" "}
            agar warna bulu, pakaian, item terbuka, dan kebun tersimpan permanen.
          </div>
        )}
      </PixelCard>

      {/* 1. DRESSING ROOM */}
      <PixelCard
        title="1. RUANG GANTI CAPYBARA"
        subtitle="Pilih Warna Bulu, Pakaian, dan Aksesori Kepala yang sudah terbuka, atau ganti nama Capybara."
        badge={<PixelBadge tone="moss">{unlocked.length}/{CAPY_COSMETICS.length} TERBUKA</PixelBadge>}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Live Preview + Rename */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex flex-col items-center justify-center border-2 border-[#3B2314] bg-[#FAF3E6] p-5 rpg-subcard">
              <PixelCapybaraSprite
                className="h-36 w-36"
                mood={data.capybara.mood}
                fur={fur}
                outfit={outfit}
                accessory={accessory}
              />
              <p className="mt-3 font-pixel text-xs text-[#2D1B10]">{capyName}</p>
              <p className="mt-1 text-[11px] text-[#6e4e37]">
                Suasana: {data.capybara.mood} • Energi {data.capybara.energy}%
              </p>
            </div>

            <form onSubmit={handleRename} className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={24}
                placeholder="Nama Capybara..."
                className="pixel-input min-w-0 flex-1 px-3 py-2 text-xs font-semibold"
              />
              <PixelButton
                type="submit"
                variant="secondary"
                size="sm"
                loading={savingName}
              >
                <Pencil className="h-3.5 w-3.5" />
                Ganti Nama
              </PixelButton>
            </form>
          </div>

          {/* Wardrobe Tabs & Grid */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "fur", label: "Warna Bulu" },
                  { id: "outfit", label: "Pakaian" },
                  { id: "accessory", label: "Aksesori Kepala" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 border-2 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    activeTab === tab.id
                      ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9]"
                      : "rpg-subcard border-[#3B2314]/40 bg-[#FAF3E6] text-[#2D1B10]"
                  }`}
                >
                  <Shirt className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {visibleCosmetics.map((item) => {
                const isUnlocked = unlockedSet.has(item.id);
                const isEquipped =
                  (item.category === "fur" && fur === item.code) ||
                  (item.category === "outfit" && outfit === item.code) ||
                  (item.category === "accessory" && accessory === item.code);
                const rarity = RARITY_META[item.rarity];

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleEquip(item)}
                    className={`text-left border-2 p-3 transition-colors cursor-pointer ${
                      isEquipped
                        ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                        : isUnlocked
                          ? "rpg-subcard border-[#3B2314]/50 bg-[#FFFDF9] hover:border-[#3B2314]"
                          : "rpg-subcard border-[#3B2314]/25 bg-[#FAF3E6] opacity-75"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-5 w-5 shrink-0 border-2 border-[#3B2314]"
                          style={{ backgroundColor: item.swatch }}
                        />
                        <span className="text-xs font-bold truncate">{item.name}</span>
                      </div>
                      <PixelBadge tone={rarity.tone}>{rarity.label}</PixelBadge>
                    </div>
                    <p className="mt-1.5 text-[11px] opacity-80 leading-snug">
                      {item.description}
                    </p>
                    <div className="mt-2 flex items-center gap-1 text-[10px] font-pixel">
                      {isEquipped ? (
                        <span className="inline-flex items-center gap-1 text-[#3A7D44]">
                          <Check className="h-3 w-3" /> DIPAKAI
                        </span>
                      ) : isUnlocked ? (
                        <span className="text-[#D97724]">KLIK UNTUK PAKAI</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#6e4e37]">
                          <Lock className="h-3 w-3" /> TERKUNCI (BLIND BOX)
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </PixelCard>

      {/* 2. BLIND BOX SHOP */}
      <PixelCard
        title="2. TOKO BLIND BOX"
        subtitle="Buka kotak kejutan untuk membuka warna bulu, jaket almamater, dan aksesori langka. Item duplikat otomatis mengembalikan 50% koin!"
        badge={<PixelBadge tone="amber">REFUND 50% DUPLIKAT</PixelBadge>}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {BLIND_BOX_TIERS.map((tier) => {
            const canAfford = coins >= tier.cost;
            const isShaking = shakingTier === tier.id;
            return (
              <div
                key={tier.id}
                className={`rpg-subcard border-2 border-[#3B2314] bg-[#FAF3E6] p-3 flex flex-col justify-between gap-2.5 ${
                  isShaking && !prefs.reducedMotion ? "animate-bounce" : ""
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex h-10 w-10 items-center justify-center border-2 border-[#3B2314] text-[#FFFDF9]"
                      style={{ backgroundColor: tier.accent }}
                    >
                      <Gift className="h-5 w-5" />
                    </span>
                    <PixelBadge tone={tier.id === "emas" ? "amber" : tier.id === "perunggu" ? "sky" : "wood"}>
                      {tier.cost} KOIN
                    </PixelBadge>
                  </div>
                  <h3 className="font-pixel text-xs">{tier.name}</h3>
                  <p className="text-xs text-[#6e4e37] leading-relaxed">{tier.tagline}</p>
                  <div className="text-[11px] font-semibold text-[#5c3a21] space-y-0.5 pt-1">
                    <div>Umum: {tier.weights.common}% • Langka: {tier.weights.rare}% • Epik: {tier.weights.epic}%</div>
                  </div>
                </div>

                <PixelButton
                  type="button"
                  variant={tier.id === "emas" ? "primary" : tier.id === "perunggu" ? "moss" : "secondary"}
                  size="sm"
                  className="w-full"
                  disabled={!canAfford || Boolean(shakingTier)}
                  loading={isShaking}
                  onClick={() => void handleOpenBlindBox(tier)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {canAfford ? `Buka (${tier.cost}c)` : `Butuh ${tier.cost}c`}
                </PixelButton>
              </div>
            );
          })}
        </div>
      </PixelCard>

      {/* 3. GROWTH GARDEN */}
      <PixelCard
        title="3. KEBUN TUMBUH (GROWTH GARDEN)"
        subtitle="Setiap kebiasaan harian yang selesai menyiram pot tanamanmu: Benih (0–1) -> Tunas (2–3) -> Mekar (4+)."
        badge={
          <div className="flex items-center gap-2">
            <PixelBadge tone="moss">{completedHabitsTotal} SIRAMAN KEBIASAAN</PixelBadge>
            <PixelButton type="button" variant="moss" size="sm" onClick={() => void handlePlantSeed()}>
              <Plus className="h-3.5 w-3.5" />
              Tanam Benih
            </PixelButton>
          </div>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {plantsWithGrowth.map((plant) => {
            const spec =
              PLANT_SPECIES.find((s) => s.id === plant.species) ?? PLANT_SPECIES[0];
            const stageLabel =
              plant.stage === "mekar"
                ? "Mekar"
                : plant.stage === "tunas"
                  ? "Tunas"
                  : "Benih";
            return (
              <div
                key={plant.id}
                className="rpg-subcard border-2 border-[#3B2314]/50 bg-[#FAF3E6] p-3 flex flex-col items-center text-center gap-1.5"
              >
                <PixelPlantSvg stage={plant.stage} bloomColor={spec.bloomColor} />
                <p className="text-xs font-bold leading-tight">{plant.name}</p>
                <PixelBadge
                  tone={
                    plant.stage === "mekar"
                      ? "moss"
                      : plant.stage === "tunas"
                        ? "amber"
                        : "wood"
                  }
                >
                  <Sprout className="h-3 w-3" />
                  {stageLabel} ({plant.effectiveWater}/4)
                </PixelBadge>
              </div>
            );
          })}
        </div>
      </PixelCard>

      {/* Blind Box Confetti Reveal Modal */}
      <PixelModal
        open={Boolean(revealResult)}
        onClose={() => setRevealResult(null)}
        title={revealResult ? `HASIL ${revealResult.tier.name.toUpperCase()}` : "HASIL BLIND BOX"}
        footer={
          <PixelButton type="button" variant="moss" size="sm" onClick={() => setRevealResult(null)}>
            SIMPAN & TUTUP
          </PixelButton>
        }
      >
        {revealResult && (
          <div className="space-y-4 text-center">
            {/* Pixel Confetti Strip */}
            {!prefs.reducedMotion && (
              <div className="flex justify-center gap-2 py-1" aria-hidden="true">
                {["#D97724", "#3A7D44", "#E9A825", "#c84b31", "#4a7c9b", "#E9A825"].map(
                  (col, i) => (
                    <span
                      key={i}
                      className="inline-block h-2.5 w-2.5 border border-[#3B2314] animate-bounce"
                      style={{
                        backgroundColor: col,
                        animationDelay: `${i * 75}ms`,
                      }}
                    />
                  )
                )}
              </div>
            )}

            <div className="mx-auto flex h-16 w-16 items-center justify-center border-2 border-[#3B2314]" style={{ backgroundColor: revealResult.item.swatch }}>
              <Sparkles className="h-7 w-7 text-[#FFFDF9]" />
            </div>

            <div>
              <PixelBadge tone={RARITY_META[revealResult.item.rarity].tone}>
                {RARITY_META[revealResult.item.rarity].label}
              </PixelBadge>
              <h4 className="mt-2 font-pixel text-sm text-[#2D1B10]">
                {revealResult.item.name}
              </h4>
              <p className="mt-1 text-xs text-[#6e4e37]">
                {revealResult.item.description}
              </p>
            </div>

            {revealResult.isDuplicate ? (
              <div className="border-2 border-[#E9A825] bg-[#FAF3E6] p-3 text-xs font-bold text-[#2D1B10]">
                Item duplikat! Kamu otomatis menerima pengembalian 50% sebesar{" "}
                <span className="text-[#D97724]">+{revealResult.refundCoins} Koin</span>.
              </div>
            ) : (
              <div className="border-2 border-[#3A7D44] bg-[#e7f6e9] p-3 text-xs font-bold text-[#173a1d]">
                Item baru berhasil dibuka! Kamu langsung bisa memakainya di Ruang Ganti.
              </div>
            )}
          </div>
        )}
      </PixelModal>
    </div>
  );
}
