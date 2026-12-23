"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

export interface CapybaraLoadout {
  fur: string;
  head: string | null;
  outfit: string | null;
  prop: string | null;
  face: string | null;
  unlocked: string[];
}

export const DEFAULT_CAPY_LOADOUT: CapybaraLoadout = {
  fur: "classic_chestnut",
  head: "yuzu",
  outfit: null,
  prop: null,
  face: null,
  unlocked: ["fur:classic_chestnut", "acc:yuzu"],
};

const STORAGE_PREFIX = "capytracker_capy_loadout_v1:";

// Module-level store keyed by userId so AppShell, BurrowRoom, CapybaraShopClient,
// and SettingsForm always stay in sync with 0ms optimistic updates.
const cacheByUser = new Map<string, CapybaraLoadout>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function storageKeyFor(userId: string): string {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

function readFromStorage(userId: string): CapybaraLoadout | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKeyFor(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CapybaraLoadout> | null;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      fur: typeof parsed.fur === "string" && parsed.fur ? parsed.fur : DEFAULT_CAPY_LOADOUT.fur,
      head: typeof parsed.head === "string" ? parsed.head : parsed.head === null ? null : "yuzu",
      outfit: typeof parsed.outfit === "string" ? parsed.outfit : null,
      prop: typeof parsed.prop === "string" ? parsed.prop : null,
      face: typeof parsed.face === "string" ? parsed.face : null,
      unlocked: Array.isArray(parsed.unlocked)
        ? Array.from(new Set(parsed.unlocked.filter((x): x is string => typeof x === "string")))
        : DEFAULT_CAPY_LOADOUT.unlocked,
    };
  } catch {
    return null;
  }
}

function writeToStorage(userId: string, next: CapybaraLoadout) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKeyFor(userId), JSON.stringify(next));
  } catch {
    // Ignore storage quota / private mode
  }
}

function getSnapshotFor(userId: string, fallback: CapybaraLoadout): CapybaraLoadout {
  const existing = cacheByUser.get(userId);
  if (existing) return existing;
  const fromStorage = readFromStorage(userId);
  const resolved = fromStorage ?? fallback;
  cacheByUser.set(userId, resolved);
  return resolved;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key && e.key.startsWith(STORAGE_PREFIX)) {
      const uid = e.key.slice(STORAGE_PREFIX.length);
      cacheByUser.delete(uid);
      cb();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(cb);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

export function useCapybaraLoadout(
  userId: string,
  serverSeed?: Partial<CapybaraLoadout>
) {
  const uid = userId || "guest";
  const seedKey = `${serverSeed?.fur ?? ""}|${serverSeed?.head ?? ""}|${serverSeed?.outfit ?? ""}|${(serverSeed?.unlocked ?? []).join(",")}`;

  const fallback = useMemo<CapybaraLoadout>(() => {
    const mergedUnlocked = Array.from(
      new Set([
        ...DEFAULT_CAPY_LOADOUT.unlocked,
        ...(serverSeed?.unlocked ?? []),
      ])
    );
    return {
      fur: serverSeed?.fur || DEFAULT_CAPY_LOADOUT.fur,
      head: serverSeed?.head !== undefined ? serverSeed.head : DEFAULT_CAPY_LOADOUT.head,
      outfit: serverSeed?.outfit ?? null,
      prop: serverSeed?.prop ?? null,
      face: serverSeed?.face ?? null,
      unlocked: mergedUnlocked,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey]);

  // Merge server unlocked items into local cache on mount without overwriting local multi-slot choices
  useEffect(() => {
    if (uid === "guest") {
      cacheByUser.set(uid, fallback);
      emit();
      return;
    }
    const stored = readFromStorage(uid);
    if (!stored) {
      cacheByUser.set(uid, fallback);
      writeToStorage(uid, fallback);
      emit();
      return;
    }
    const mergedUnlocked = Array.from(new Set([...stored.unlocked, ...fallback.unlocked]));
    if (mergedUnlocked.length !== stored.unlocked.length) {
      const next = { ...stored, unlocked: mergedUnlocked };
      cacheByUser.set(uid, next);
      writeToStorage(uid, next);
      emit();
    }
  }, [uid, fallback]);

  const loadout = useSyncExternalStore(
    subscribe,
    () => getSnapshotFor(uid, fallback),
    () => fallback
  );

  const updateLoadout = useCallback(
    (patch: Partial<CapybaraLoadout>) => {
      if (uid === "guest") return;
      const current = getSnapshotFor(uid, fallback);
      const next: CapybaraLoadout = {
        ...current,
        ...patch,
        unlocked: patch.unlocked
          ? Array.from(new Set(patch.unlocked))
          : current.unlocked,
      };
      cacheByUser.set(uid, next);
      writeToStorage(uid, next);
      emit();
    },
    [uid, fallback]
  );

  return { loadout, updateLoadout };
}
