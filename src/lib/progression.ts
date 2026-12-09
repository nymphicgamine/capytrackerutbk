import type { SupabaseClient } from "@supabase/supabase-js";
import { xpForNextLevel } from "./types.ts";

export interface ProgressionResult {
  level: number;
  xp: number;
  coins: number;
  leveledUp: boolean;
}

export function computeLevelUp(
  currentLevel: number,
  currentXp: number,
  currentCoins: number,
  xpDelta: number,
  coinsDelta: number
): ProgressionResult {
  let level = Math.max(1, currentLevel);
  let xp = Math.max(0, currentXp) + Math.max(0, xpDelta);
  const coins = Math.max(0, currentCoins) + Math.max(0, coinsDelta);
  const startLevel = level;

  while (xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level);
    level += 1;
  }

  return {
    level,
    xp,
    coins,
    leveledUp: level > startLevel,
  };
}

/**
 * Awards XP and Coins to the authenticated user's progression row under RLS.
 */
export async function awardUserRewards(
  supabase: SupabaseClient,
  userId: string,
  xpDelta: number,
  coinsDelta: number
): Promise<{ data: ProgressionResult | null; error: string | null }> {
  const { data: current, error: readErr } = await supabase
    .from("user_progression")
    .select("level, xp, coins")
    .eq("user_id", userId)
    .single<{ level: number; xp: number; coins: number }>();

  if (readErr || !current) {
    return { data: null, error: readErr?.message ?? "Failed to read progression." };
  }

  const next = computeLevelUp(
    current.level,
    current.xp,
    current.coins,
    xpDelta,
    coinsDelta
  );

  const { data: updated, error: updateErr } = await supabase
    .from("user_progression")
    .update({
      level: next.level,
      xp: next.xp,
      coins: next.coins,
    })
    .eq("user_id", userId)
    .select("level, xp, coins")
    .single<{ level: number; xp: number; coins: number }>();

  if (updateErr || !updated) {
    return {
      data: null,
      error: updateErr?.message ?? "Failed to save progression.",
    };
  }

  return {
    data: {
      level: updated.level,
      xp: updated.xp,
      coins: updated.coins,
      leveledUp: next.leveledUp,
    },
    error: null,
  };
}
