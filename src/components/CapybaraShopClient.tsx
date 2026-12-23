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
import { GUEST_READONLY_MESSAGE, isGuestUserId } from "@/lib/guest";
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
import { useComfortPrefs } from "@/lib/useTheme";
import { useCapybaraLoadout } from "@/lib/useCapybaraLoadout";
import { playSfx } from "@/lib/sfx";
import { PixelCapybaraSprite, PixelCosmeticIcon } from "./PixelCapybaraSprite";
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
  const isGuest = Boolean(data.isGuest) || isGuestUserId(userId);

  const [coins, setCoins] = useState(data.progression.coins);
  const [capyName, setCapyName] = useState(data.capybara.capybara_name);
  const [nameInput, setNameInput] = useState(data.capybara.capybara_name);
  const [savingName, setSavingName] = useState(false);

  const { loadout, updateLoadout } = useCapybaraLoadout(userId, {
    fur: initialFur,
    head: data.capybara.equipped_accessory ?? "yuzu",
    outfit: initialOutfit,
    unlocked: initialUnlocked,
  });
  const [activeTab, setActiveTab] = useState<CosmeticCategory>("head");
  const [buyingId, setBuyingId] = useState<string | null>(null);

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

  const unlockedSet = useMemo(() => new Set(loadout.unlocked), [loadout.unlocked]);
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
      // Only a missing column means "migration not run"; other errors are transient.
      if (/column|schema cache/i.test(error.message)) {
        setDbReady(false);
        pushToast(
          "Kolom Fase 3 belum ada di Supabase. Jalankan supabase/phase3_migration.sql.",
          "info"
        );
      } else {
        pushToast(error.message, "error");
      }
      return false;
    }
    return true;
  }

  async function handleRename(e: React.FormEvent) {
    e.preventDefault();
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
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

  async function handleBuyOrEquip(item: CapyCosmeticItem) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    // 1. Direct purchase if locked
    if (!unlockedSet.has(item.id)) {
      if (buyingId) return;
      if (coins < item.price) {
        pushToast(
          `Butuh ${item.price} CP untuk membeli ${item.name} (CP kamu: ${coins}), atau coba buka Blind Box!`,
          "info"
        );
        return;
      }
      setBuyingId(item.id);
      try {
        const supabase = createSupabaseBrowserClient();
        const { data: progRow } = await supabase
          .from("user_progression")
          .select("coins")
          .eq("user_id", userId)
          .single<{ coins: number }>();
        const baseCoins = progRow ? progRow.coins : coins;
        if (baseCoins < item.price) {
          setCoins(baseCoins);
          pushToast(`CP tidak cukup (tersisa ${baseCoins} CP).`, "error");
          return;
        }
        const nextCoins = baseCoins - item.price;
        const { data: updatedRows, error: coinErr } = await supabase
          .from("user_progression")
          .update({ coins: nextCoins })
          .eq("user_id", userId)
          .eq("coins", baseCoins)
          .select("coins");
        if (coinErr || !updatedRows || updatedRows.length === 0) {
          pushToast(coinErr?.message ?? "Saldo CP berubah di tab lain. Coba lagi.", "error");
          router.refresh();
          return;
        }

        const nextUnlocked = [...loadout.unlocked, item.id];
        setCoins(nextCoins);
        const slotPatch: Partial<typeof loadout> =
          item.category === "fur"
            ? { fur: item.code, unlocked: nextUnlocked }
            : item.category === "head"
              ? { head: item.code, unlocked: nextUnlocked }
              : item.category === "outfit"
                ? { outfit: item.code, unlocked: nextUnlocked }
                : item.category === "prop"
                  ? { prop: item.code, unlocked: nextUnlocked }
                  : { face: item.code, unlocked: nextUnlocked };

        updateLoadout(slotPatch);
        if (dbReady) {
          const dbPatch: Record<string, unknown> = { unlocked_items: nextUnlocked };
          if (item.category === "fur") dbPatch.equipped_fur = item.code;
          if (item.category === "head") dbPatch.equipped_accessory = item.code;
          if (item.category === "outfit") dbPatch.equipped_outfit = item.code;
          await saveCapybaraRow(dbPatch);
        }
        pushToast(`${item.name} dibeli (${item.price} CP) dan langsung dipakai!`, "success");
      } finally {
        setBuyingId(null);
      }
      return;
    }

    // 2. Equip / unequip in 0ms optimistically across all slots simultaneously (no slow router.refresh!)
    playSfx("equip");
    if (item.category === "fur") {
      updateLoadout({ fur: item.code });
      if (dbReady) void saveCapybaraRow({ equipped_fur: item.code });
    } else if (item.category === "head") {
      const next = loadout.head === item.code ? "none" : item.code;
      updateLoadout({ head: next });
      void saveCapybaraRow({ equipped_accessory: next });
    } else if (item.category === "outfit") {
      const next = loadout.outfit === item.code ? null : item.code;
      updateLoadout({ outfit: next });
      if (dbReady) void saveCapybaraRow({ equipped_outfit: next });
    } else if (item.category === "prop") {
      const next = loadout.prop === item.code ? null : item.code;
      updateLoadout({ prop: next });
    } else {
      const next = loadout.face === item.code ? null : item.code;
      updateLoadout({ face: next });
    }
    pushToast(`${item.name} diperbarui pada ${capyName}!`, "success");
  }

  async function handleOpenBlindBox(tier: BlindBoxTier) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    if (shakingTier) return;
    // Without the Phase 3 columns the unlocked item would vanish on refresh after coins are spent.
    if (!dbReady) {
      pushToast("Blind Box butuh migrasi Fase 3 supaya itemmu tersimpan.", "info");
      return;
    }
    if (coins < tier.cost) {
      pushToast(
        `Koin tidak cukup! Butuh ${tier.cost} CP, koinmu saat ini ${coins} CP.`,
        "error"
      );
      return;
    }

    setShakingTier(tier.id);
    window.setTimeout(async () => {
      try {
        const result = rollBlindBox(tier, loadout.unlocked);
        const nextUnlocked = result.isDuplicate
          ? loadout.unlocked
          : [...loadout.unlocked, result.item.id];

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

        const baseCoins = progRow ? progRow.coins : coins;
        const serverNextCoins = baseCoins - tier.cost + result.refundCoins;
        // Compare-and-set on the old balance: two tabs can no longer spend the same coins.
        const { data: updatedRows, error: coinErr } = await supabase
          .from("user_progression")
          .update({ coins: serverNextCoins })
          .eq("user_id", userId)
          .eq("coins", baseCoins)
          .select("coins");

        if (coinErr) {
          pushToast(coinErr.message, "error");
          return;
        }
        if (!updatedRows || updatedRows.length === 0) {
          pushToast("Saldo koin berubah di tab lain. Coba lagi.", "error");
          router.refresh();
          return;
        }

        setCoins(serverNextCoins);
        updateLoadout({ unlocked: nextUnlocked });
        if (dbReady && !result.isDuplicate) {
          await saveCapybaraRow({ unlocked_items: nextUnlocked });
        }

        setRevealResult({ tier, ...result });
        pushToast(
          result.isDuplicate
            ? `Duplikat! +${result.refundCoins} CP Refund (${result.item.name})`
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
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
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
    <div className="min-w-0 space-y-5 rpg-appear">
      {/* Header Card */}
      <PixelCard
        title="CAPYBARA, TOKO BLIND BOX & KEBUN TUMBUH"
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

      {/* 1. DRESSING ROOM (MULTI-SLOT) */}
      <PixelCard
        title="1. RUANG GANTI CAPYBARA (MULTI-SLOT)"
        subtitle="Pakai 5 slot bersamaan — beli pakai CP atau Blind Box."
        badge={<PixelBadge tone="moss">{loadout.unlocked.length}/{CAPY_COSMETICS.length} MILIK</PixelBadge>}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Live Preview + Active Slots + Rename */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex flex-col items-center justify-center border-2 border-[#3B2314] bg-[#FAF3E6] p-4 rpg-subcard">
              <PixelCapybaraSprite
                className="h-40 w-40"
                mood={data.capybara.mood}
                fur={loadout.fur}
                outfit={loadout.outfit}
                accessory={loadout.head}
                prop={loadout.prop}
                face={loadout.face}
              />
              <p className="mt-2 font-pixel text-xs">{capyName}</p>
              <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                Suasana: {data.capybara.mood} • Energi {data.capybara.energy}%
              </p>

              {/* Active Multi-Slot Summary */}
              <div className="mt-3 flex flex-wrap justify-center gap-1 text-[10px]">
                <PixelBadge tone="amber">Topi: {loadout.head && loadout.head !== "none" ? loadout.head : "-"}</PixelBadge>
                <PixelBadge tone="moss">Baju: {loadout.outfit ?? "-"}</PixelBadge>
                <PixelBadge tone="sky">Prop: {loadout.prop ?? "-"}</PixelBadge>
                <PixelBadge tone="wood">Wajah: {loadout.face ?? "-"}</PixelBadge>
              </div>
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

          {/* Wardrobe Multi-Slot Tabs & Grid */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "head", label: "Topi & Helm" },
                  { id: "outfit", label: "Pakaian" },
                  { id: "prop", label: "Properti" },
                  { id: "face", label: "Wajah & Aura" },
                  { id: "fur", label: "Warna Bulu" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 border-2 px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    activeTab === tab.id
                      ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9]"
                      : "rpg-subcard border-[#3B2314]/40 bg-[#FAF3E6] text-[#2D1B10]"
                  }`}
                >
                  <Shirt className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="max-h-[430px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {visibleCosmetics.map((item) => {
                const isUnlocked = unlockedSet.has(item.id);
                const isEquipped =
                  (item.category === "fur" && loadout.fur === item.code) ||
                  (item.category === "head" && loadout.head === item.code) ||
                  (item.category === "outfit" && loadout.outfit === item.code) ||
                  (item.category === "prop" && loadout.prop === item.code) ||
                  (item.category === "face" && loadout.face === item.code);
                const rarity = RARITY_META[item.rarity];

                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={buyingId === item.id}
                    onClick={() => void handleBuyOrEquip(item)}
                    className={`text-left border-2 p-2.5 transition-colors cursor-pointer ${
                      isEquipped
                        ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                        : isUnlocked
                          ? "rpg-subcard border-[#3B2314]/50 bg-[#FFFDF9] hover:border-[#3B2314]"
                          : "rpg-subcard border-[#3B2314]/30 bg-[#FAF3E6] hover:border-[#D97724]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#3B2314] bg-[#FFFDF9] p-1">
                          <PixelCosmeticIcon item={item} className="h-8 w-8" />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-xs font-bold break-words">{item.name}</span>
                          <span className="text-[10px] opacity-75">{rarity.label}</span>
                        </div>
                      </div>
                      {isEquipped ? (
                        <PixelBadge tone="moss">EQUIPPED</PixelBadge>
                      ) : isUnlocked ? (
                        <PixelBadge tone="sky">MILIK</PixelBadge>
                      ) : (
                        <PixelBadge tone="amber">{item.price} CP</PixelBadge>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] opacity-80 leading-snug">
                      {item.description}
                    </p>
                    <div className="mt-2 flex items-center gap-1 text-[10px] font-pixel">
                      {isEquipped ? (
                        <span className="inline-flex items-center gap-1 text-[#3A7D44]">
                          <Check className="h-3 w-3" /> DIPAKAI (KLIK LEPAS)
                        </span>
                      ) : isUnlocked ? (
                        <span className="text-[#D97724]">KLIK UNTUK PAKAI</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#6e4e37]">
                          <Lock className="h-3 w-3" /> BELI {item.price} CP / BLIND BOX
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
        subtitle="Benih (0–1) → Tunas (2–3) → Mekar (4+)."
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

            <div className="mx-auto flex h-20 w-20 items-center justify-center border-2 border-[#3B2314] bg-[#FAF3E6] p-2">
              <PixelCosmeticIcon item={revealResult.item} className="h-14 w-14" />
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
