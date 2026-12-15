"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  COMFORT_KEY,
  DEFAULT_COMFORT_PREFS,
  LEGACY_THEME_KEY,
  WALLPAPER_KEY,
  applyComfortToDom,
  applyWallpaperToDom,
  isWallpaperId,
  type ComfortPrefs,
  type WallpaperId,
} from "./theme-config";

// One module-level store per setting: every component calling the hook reads the
// same value, and a change re-renders all of them (no per-component copies/events).
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === WALLPAPER_KEY) {
      wallpaperCache = null;
      const next = readWallpaper();
      applyWallpaperToDom(next);
    }
    if (e.key === COMFORT_KEY) {
      comfortCache = null;
      applyComfortToDom(readComfortRaw());
    }
    cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

// ---- Wallpaper -------------------------------------------------------------
let wallpaperCache: WallpaperId | null = null;

function readWallpaper(): WallpaperId {
  if (wallpaperCache) return wallpaperCache;
  let value: WallpaperId = "krem";
  try {
    const saved = window.localStorage.getItem(WALLPAPER_KEY);
    if (isWallpaperId(saved)) value = saved;
    else if (window.localStorage.getItem(LEGACY_THEME_KEY) === "dark") value = "malam";
  } catch {
    // Storage blocked (private mode): fall back to in-memory value.
  }
  wallpaperCache = value;
  return value;
}

export function useThemeMode() {
  const wallpaper = useSyncExternalStore(subscribe, readWallpaper, () => "krem" as WallpaperId);

  const setWallpaper = useCallback((next: WallpaperId) => {
    wallpaperCache = next;
    try {
      window.localStorage.setItem(WALLPAPER_KEY, next);
      window.localStorage.setItem(LEGACY_THEME_KEY, next === "malam" ? "dark" : "light");
    } catch {
      // Still applied for this session.
    }
    applyWallpaperToDom(next);
    emit();
  }, []);

  const toggleTheme = useCallback(
    () => setWallpaper(readWallpaper() === "malam" ? "krem" : "malam"),
    [setWallpaper]
  );

  return {
    theme: wallpaper === "malam" ? ("dark" as const) : ("light" as const),
    wallpaper,
    setWallpaper,
    toggleTheme,
  };
}

// ---- Comfort prefs ---------------------------------------------------------
let comfortCache: ComfortPrefs | null = null;

function readComfortRaw(): ComfortPrefs {
  if (comfortCache) return comfortCache;
  let value = DEFAULT_COMFORT_PREFS;
  try {
    const raw = window.localStorage.getItem(COMFORT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ComfortPrefs> | null;
      value = {
        focusMode: parsed?.focusMode === true,
        reducedMotion: parsed?.reducedMotion === true,
        sfxEnabled: parsed?.sfxEnabled !== false,
      };
    }
  } catch {
    // Malformed JSON or blocked storage: keep defaults.
  }
  comfortCache = value;
  return value;
}

export function useComfortPrefs() {
  // getSnapshot must return a stable reference; readComfortRaw caches it.
  const prefs = useSyncExternalStore(subscribe, readComfortRaw, () => DEFAULT_COMFORT_PREFS);

  const updateComfort = useCallback((patch: Partial<ComfortPrefs>) => {
    const next = { ...readComfortRaw(), ...patch };
    comfortCache = next;
    try {
      window.localStorage.setItem(COMFORT_KEY, JSON.stringify(next));
    } catch {
      // Still applied for this session.
    }
    applyComfortToDom(next);
    emit();
  }, []);

  return useMemo(() => ({ prefs, updateComfort }), [prefs, updateComfort]);
}
