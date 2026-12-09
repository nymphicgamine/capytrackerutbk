import type { FacingDirection, OnlineFriendPresence } from "./types";

export const BURROW_PRESENCE_CHANNEL = "burrow-presence";

export const DEFAULT_CAPY_POS = { x: 45, y: 74 } as const;

/**
 * Clamps normalized (0..100%) cabin coordinates safely inside the isometric
 * honey-oak floor diamond (below both angled baseboards, above bottom bar).
 */
export function clampToWalkableFloor(
  rawX: number,
  rawY: number
): { x: number; y: number } {
  const x = Math.min(82, Math.max(16, rawX));
  const minFloorY = 60 + 0.54 * Math.abs(x - 50);
  const y = Math.min(88, Math.max(minFloorY, rawY));
  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
  };
}

export const STATUS_PRESETS = [
  "Chilling in The Burrow",
  "Studying PK...",
  "Studying PU...",
  "Exam Mode",
  "Steeping warm tea",
] as const;

export type PresenceRecord = Record<string, Array<Partial<OnlineFriendPresence>>>;

/**
 * Extracts ONLY actively online accepted friends from Supabase Realtime presence state.
 * Excludes the current user and ignores anyone not in acceptedFriendIds.
 */
export function filterOnlineAcceptedFriends(
  presenceState: PresenceRecord,
  currentUserId: string,
  acceptedFriendIds: ReadonlySet<string>
): OnlineFriendPresence[] {
  const seen = new Set<string>();
  const onlineFriends: OnlineFriendPresence[] = [];

  for (const [key, metas] of Object.entries(presenceState)) {
    const latest = metas?.[metas.length - 1];
    const userId = (latest?.userId || key || "").trim();
    if (!userId || userId === currentUserId) continue;
    if (!acceptedFriendIds.has(userId) || seen.has(userId)) continue;

    const validFacing: FacingDirection | undefined =
      latest?.facing === "left" || latest?.facing === "right"
        ? latest.facing
        : undefined;
    const validX =
      typeof latest?.x === "number" && Number.isFinite(latest.x)
        ? clampToWalkableFloor(latest.x, latest.y ?? DEFAULT_CAPY_POS.y).x
        : undefined;
    const validY =
      typeof latest?.y === "number" && Number.isFinite(latest.y)
        ? clampToWalkableFloor(latest.x ?? DEFAULT_CAPY_POS.x, latest.y).y
        : undefined;

    seen.add(userId);
    onlineFriends.push({
      userId,
      displayName: latest?.displayName?.trim() || "Study Buddy",
      capybaraName: latest?.capybaraName?.trim() || "Mochi",
      equippedAccessory: latest?.equippedAccessory ?? null,
      mood: latest?.mood || "cozy",
      statusText: latest?.statusText?.trim() || "Chilling in The Burrow",
      x: validX,
      y: validY,
      facing: validFacing,
    });
  }

  return onlineFriends;
}
