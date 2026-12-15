"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  PRIORITY_WEIGHTS,
  TIMED_SIMULATION_TASKS,
  UTBK_2026_SUBMATERI,
  type ClusterCode,
  type ErrorCategory,
  type PriorityLevel,
  type SectionCode,
  type StudyStatus,
  type SubmateriItem,
  type SubtestCode,
  type WeekNumber,
} from "@/data/utbk2026Data";

export interface SubmateriTrackEntry {
  status: StudyStatus;
  stars: number; // 0 (belum dinilai) or 1..5
  note: string;
  last_reviewed_at: string | null;
}

export interface SubtestTryoutLog {
  id: string;
  tanggal: string;
  subtes: SubtestCode;
  benar: number;
  total: number;
  waktuMenit: number;
  kategoriSalah: ErrorCategory;
  skorPersen: number;
  skorUtbk: number;
}

export interface UtbkTrackerState {
  version: 1;
  weightedMode: boolean;
  targetDate: string;
  planStartDate: string;
  progress: Record<string, SubmateriTrackEntry>;
  weekOverrides: Record<string, WeekNumber>;
  simulationDone: Record<string, boolean>;
  tryoutLogs: SubtestTryoutLog[];
}

const SYNC_EVENT = "capytracker-utbk2026-sync";
const THEME_KEY = "capytracker_theme_v1";
const WALLPAPER_KEY = "capytracker_wallpaper_v1";
const WALLPAPER_SYNC_EVENT = "capytracker-wallpaper-sync";
const COMFORT_KEY = "capytracker_comfort_v1";
const COMFORT_SYNC_EVENT = "capytracker-comfort-sync";

export interface ComfortPrefs {
  readingComfort: boolean;
  focusMode: boolean;
  reducedMotion: boolean;
}

const DEFAULT_COMFORT_PREFS: ComfortPrefs = {
  readingComfort: false,
  focusMode: false,
  reducedMotion: false,
};

function applyComfortToDom(prefs: ComfortPrefs) {
  document.documentElement.dataset.readingComfort = prefs.readingComfort ? "true" : "false";
  document.documentElement.dataset.focusMode = prefs.focusMode ? "true" : "false";
  document.documentElement.dataset.reducedMotion = prefs.reducedMotion ? "true" : "false";
}

export type WallpaperId = "krem" | "moss" | "langit" | "lavender" | "malam";

export interface WallpaperTheme {
  id: WallpaperId;
  label: string;
  swatch: string;
  dotSwatch: string;
  isDark: boolean;
}

export const WALLPAPER_THEMES: readonly WallpaperTheme[] = [
  { id: "krem", label: "Jurnal Krem", swatch: "#FBF6EC", dotSwatch: "#E4D3B5", isDark: false },
  { id: "moss", label: "Hutan Moss", swatch: "#EEF5EE", dotSwatch: "#CCE0CD", isDark: false },
  { id: "langit", label: "Langit Pagi", swatch: "#EEF4FA", dotSwatch: "#CBDCEE", isDark: false },
  { id: "lavender", label: "Senja Lavender", swatch: "#F4F0FA", dotSwatch: "#DBD1EC", isDark: false },
  { id: "malam", label: "Malam Burrow", swatch: "#1B1512", dotSwatch: "#2F241D", isDark: true },
] as const;

function isValidWallpaperId(value: string | null): value is WallpaperId {
  return (
    value === "krem" ||
    value === "moss" ||
    value === "langit" ||
    value === "lavender" ||
    value === "malam"
  );
}

function applyWallpaperToDom(id: WallpaperId) {
  const theme = id === "malam" ? "dark" : "light";
  document.documentElement.dataset.wallpaper = id;
  document.documentElement.dataset.theme = theme;
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildDefaultTrackerState(
  initialTargetDate?: string | null
): UtbkTrackerState {
  const today = todayIsoDate();
  const progress: Record<string, SubmateriTrackEntry> = {};

  for (const item of UTBK_2026_SUBMATERI) {
    const isSeedDone = item.defaultStatus === "Selesai";
    progress[item.id] = {
      status: item.defaultStatus,
      stars: isSeedDone ? 4 : 0,
      note: "",
      last_reviewed_at: isSeedDone ? today : null,
    };
  }

  return {
    version: 1,
    weightedMode: false,
    targetDate: initialTargetDate || "2027-04-21",
    planStartDate: today,
    progress,
    weekOverrides: {},
    simulationDone: {},
    tryoutLogs: [],
  };
}

export function computeProgressPct(
  items: SubmateriItem[],
  progress: Record<string, SubmateriTrackEntry>,
  weighted: boolean
): { completed: number; inProgress: number; total: number; pct: number } {
  if (items.length === 0) {
    return { completed: 0, inProgress: 0, total: 0, pct: 0 };
  }

  let completed = 0;
  let inProgress = 0;
  let earnedWeight = 0;
  let totalWeight = 0;

  for (const item of items) {
    const st = progress[item.id]?.status ?? item.defaultStatus;
    const w = weighted ? PRIORITY_WEIGHTS[item.priority] : 1;
    totalWeight += w;
    if (st === "Selesai") {
      completed += 1;
      earnedWeight += w;
    } else if (st === "Sedang") {
      inProgress += 1;
    }
  }

  const pct =
    totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 1000) / 10 : 0;

  return { completed, inProgress, total: items.length, pct };
}

export function isNeedsReview(
  item: SubmateriItem,
  entry: SubmateriTrackEntry | undefined,
  nowMs: number = Date.now()
): { due: boolean; reason: string } {
  const st = entry?.status ?? item.defaultStatus;
  const stars = entry?.stars ?? 0;

  if (stars >= 1 && stars <= 2) {
    return { due: true, reason: `Rating rendah (${stars} Bintang)` };
  }

  if (st !== "Belum") {
    if (!entry?.last_reviewed_at) {
      return { due: true, reason: "Belum pernah direview ulang" };
    }
    const parsed = new Date(entry.last_reviewed_at).getTime();
    if (!Number.isNaN(parsed)) {
      const diffDays = Math.floor((nowMs - parsed) / (1000 * 60 * 60 * 24));
      if (diffDays > 7) {
        return { due: true, reason: `${diffDays} hari belum direview` };
      }
    }
  }

  return { due: false, reason: "" };
}

function sanitizeImportedState(
  raw: unknown,
  fallbackTargetDate?: string | null
): UtbkTrackerState {
  const base = buildDefaultTrackerState(fallbackTargetDate);
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Partial<UtbkTrackerState>;

  const mergedProgress: Record<string, SubmateriTrackEntry> = {
    ...base.progress,
  };
  if (obj.progress && typeof obj.progress === "object") {
    for (const item of UTBK_2026_SUBMATERI) {
      const candidate = obj.progress[item.id];
      if (!candidate || typeof candidate !== "object") continue;
      const validStatus: StudyStatus =
        candidate.status === "Selesai" ||
        candidate.status === "Sedang" ||
        candidate.status === "Belum"
          ? candidate.status
          : item.defaultStatus;
      const rawStars = Number(candidate.stars ?? 0);
      const validStars =
        Number.isFinite(rawStars) && rawStars >= 0 && rawStars <= 5
          ? Math.round(rawStars)
          : 0;
      mergedProgress[item.id] = {
        status: validStatus,
        stars: validStars,
        note:
          typeof candidate.note === "string"
            ? candidate.note.slice(0, 500)
            : "",
        last_reviewed_at:
          typeof candidate.last_reviewed_at === "string" &&
          candidate.last_reviewed_at
            ? candidate.last_reviewed_at
            : null,
      };
    }
  }

  const weekOverrides: Record<string, WeekNumber> = {};
  if (obj.weekOverrides && typeof obj.weekOverrides === "object") {
    for (const [k, v] of Object.entries(obj.weekOverrides)) {
      if (v === 1 || v === 2 || v === 3 || v === 4) {
        weekOverrides[k] = v;
      }
    }
  }

  const simulationDone: Record<string, boolean> = {};
  if (obj.simulationDone && typeof obj.simulationDone === "object") {
    for (const sim of TIMED_SIMULATION_TASKS) {
      simulationDone[sim.id] = Boolean(obj.simulationDone[sim.id]);
    }
  }

  const validSubtests = new Set<SubtestCode>([
    "PU",
    "PPU",
    "PBM",
    "PK",
    "LBI",
    "LBE",
    "PM",
  ]);
  const validErrors = new Set<ErrorCategory>(["Konsep", "Hitung", "Waktu"]);

  const tryoutLogs: SubtestTryoutLog[] = Array.isArray(obj.tryoutLogs)
    ? obj.tryoutLogs
        .filter((row): row is SubtestTryoutLog => Boolean(row && typeof row === "object"))
        .map((row, idx) => {
          const subtes: SubtestCode = validSubtests.has(row.subtes)
            ? row.subtes
            : "PU";
          const total = Math.max(1, Math.round(Number(row.total) || 20));
          const benar = Math.min(
            total,
            Math.max(0, Math.round(Number(row.benar) || 0))
          );
          const waktuMenit = Math.max(1, Number(row.waktuMenit) || 20);
          const kategoriSalah: ErrorCategory = validErrors.has(row.kategoriSalah)
            ? row.kategoriSalah
            : "Konsep";
          return {
            id: typeof row.id === "string" && row.id ? row.id : `to-${idx}-${Date.now()}`,
            tanggal:
              typeof row.tanggal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(row.tanggal)
                ? row.tanggal
                : todayIsoDate(),
            subtes,
            benar,
            total,
            waktuMenit,
            kategoriSalah,
            skorPersen: Math.round((benar / total) * 100),
            skorUtbk: Math.round((benar / total) * 1000),
          };
        })
    : [];

  return {
    version: 1,
    weightedMode: Boolean(obj.weightedMode),
    targetDate:
      typeof obj.targetDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.targetDate)
        ? obj.targetDate
        : base.targetDate,
    planStartDate:
      typeof obj.planStartDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(obj.planStartDate)
        ? obj.planStartDate
        : base.planStartDate,
    progress: mergedProgress,
    weekOverrides,
    simulationDone,
    tryoutLogs,
  };
}

export function useThemeMode() {
  const [wallpaper, setWallpaperState] = useState<WallpaperId>("krem");

  useEffect(() => {
    const savedWp = window.localStorage.getItem(WALLPAPER_KEY);
    const savedLegacy = window.localStorage.getItem(THEME_KEY);
    const next: WallpaperId = isValidWallpaperId(savedWp)
      ? savedWp
      : savedLegacy === "dark"
        ? "malam"
        : "krem";
    setWallpaperState(next);
    applyWallpaperToDom(next);

    const onWallpaperSync = (e: Event) => {
      const detail = (e as CustomEvent<WallpaperId>).detail;
      if (isValidWallpaperId(detail)) {
        setWallpaperState(detail);
        applyWallpaperToDom(detail);
      }
    };
    window.addEventListener(WALLPAPER_SYNC_EVENT, onWallpaperSync);
    return () => window.removeEventListener(WALLPAPER_SYNC_EVENT, onWallpaperSync);
  }, []);

  const setWallpaper = useCallback((next: WallpaperId) => {
    setWallpaperState(next);
    window.localStorage.setItem(WALLPAPER_KEY, next);
    window.localStorage.setItem(THEME_KEY, next === "malam" ? "dark" : "light");
    applyWallpaperToDom(next);
    window.dispatchEvent(new CustomEvent(WALLPAPER_SYNC_EVENT, { detail: next }));
  }, []);

  const toggleTheme = useCallback(() => {
    setWallpaper(wallpaper === "malam" ? "krem" : "malam");
  }, [wallpaper, setWallpaper]);

  return {
    theme: wallpaper === "malam" ? ("dark" as const) : ("light" as const),
    wallpaper,
    setWallpaper,
    toggleTheme,
  };
}

export function useComfortPrefs() {
  const [prefs, setPrefs] = useState<ComfortPrefs>(DEFAULT_COMFORT_PREFS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(COMFORT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ComfortPrefs>;
        const next: ComfortPrefs = {
          readingComfort: Boolean(parsed.readingComfort),
          focusMode: Boolean(parsed.focusMode),
          reducedMotion: Boolean(parsed.reducedMotion),
        };
        setPrefs(next);
        applyComfortToDom(next);
      } else {
        applyComfortToDom(DEFAULT_COMFORT_PREFS);
      }
    } catch {
      applyComfortToDom(DEFAULT_COMFORT_PREFS);
    }

    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<ComfortPrefs>).detail;
      if (detail) {
        setPrefs(detail);
        applyComfortToDom(detail);
      }
    };
    window.addEventListener(COMFORT_SYNC_EVENT, onSync);
    return () => window.removeEventListener(COMFORT_SYNC_EVENT, onSync);
  }, []);

  const updateComfort = useCallback((patch: Partial<ComfortPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(COMFORT_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota error
      }
      applyComfortToDom(next);
      window.dispatchEvent(new CustomEvent(COMFORT_SYNC_EVENT, { detail: next }));
      return next;
    });
  }, []);

  return { prefs, updateComfort };
}

export function useUtbkTrackerStore(
  userId: string,
  profileTargetDate?: string | null
) {
  const storageKey = `capytracker_utbk2026_v1:${userId || "guest"}`;
  const [state, setState] = useState<UtbkTrackerState>(() =>
    buildDefaultTrackerState(profileTargetDate)
  );
  const [hydrated, setHydrated] = useState(false);
  const syncTimerRef = useRef<number | null>(null);

  // Hydrate from localStorage first, then merge remote Supabase study_plans.config.utbk2026 if available
  useEffect(() => {
    let localLoaded: UtbkTrackerState | null = null;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        localLoaded = sanitizeImportedState(
          JSON.parse(raw),
          profileTargetDate
        );
        setState(localLoaded);
      } else if (profileTargetDate) {
        setState(buildDefaultTrackerState(profileTargetDate));
      }
    } catch {
      // Ignore malformed localStorage
    }
    setHydrated(true);

    if (!userId || userId === "guest") return;

    let cancelled = false;
    (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data } = await supabase
          .from("study_plans")
          .select("config")
          .eq("user_id", userId)
          .maybeSingle<{ config: Record<string, unknown> }>();

        if (
          !cancelled &&
          !localLoaded &&
          data?.config &&
          typeof data.config === "object" &&
          data.config.utbk2026
        ) {
          const remoteState = sanitizeImportedState(
            data.config.utbk2026,
            profileTargetDate
          );
          setState(remoteState);
          window.localStorage.setItem(storageKey, JSON.stringify(remoteState));
        }
      } catch {
        // Offline or schema not applied yet — localStorage works seamlessly
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [storageKey, userId, profileTargetDate]);

  // Cross-component live sync in same tab & multi-tab
  useEffect(() => {
    const onCustomSync = (e: Event) => {
      const detail = (e as CustomEvent<UtbkTrackerState>).detail;
      if (detail) setState(detail);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === storageKey && e.newValue) {
        try {
          setState(
            sanitizeImportedState(JSON.parse(e.newValue), profileTargetDate)
          );
        } catch {
          // Ignore
        }
      }
    };
    window.addEventListener(SYNC_EVENT, onCustomSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onCustomSync);
      window.removeEventListener("storage", onStorage);
    };
  }, [storageKey, profileTargetDate]);

  const persistRemote = useCallback(
    (next: UtbkTrackerState, newTargetDate?: string) => {
      if (!userId || userId === "guest") return;
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = window.setTimeout(async () => {
        try {
          const supabase = createSupabaseBrowserClient();
          const { data: existing } = await supabase
            .from("study_plans")
            .select("config")
            .eq("user_id", userId)
            .maybeSingle<{ config: Record<string, unknown> }>();

          const mergedConfig = {
            ...(existing?.config ?? {}),
            utbk2026: next,
          };

          await supabase
            .from("study_plans")
            .upsert(
              {
                user_id: userId,
                config: mergedConfig,
              },
              { onConflict: "user_id" }
            );

          if (newTargetDate) {
            await supabase
              .from("profiles")
              .update({ target_date: newTargetDate })
              .eq("id", userId);
          }
        } catch {
          // Graceful fallback to localStorage
        }
      }, 450);
    },
    [userId]
  );

  const commitState = useCallback(
    (
      updater: (prev: UtbkTrackerState) => UtbkTrackerState,
      changedTargetDate?: string
    ) => {
      setState((prev) => {
        const next = updater(prev);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
          window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
        } catch {
          // Ignore quota error
        }
        persistRemote(next, changedTargetDate);
        return next;
      });
    },
    [storageKey, persistRemote]
  );

  const updateSubmateri = useCallback(
    (
      submateriId: string,
      patch: Partial<SubmateriTrackEntry>,
      touchReviewDate = false
    ) => {
      commitState((prev) => {
        const cur = prev.progress[submateriId] ?? {
          status: "Belum" as StudyStatus,
          stars: 0,
          note: "",
          last_reviewed_at: null,
        };
        const shouldStamp =
          touchReviewDate ||
          (patch.status && patch.status !== "Belum" && patch.status !== cur.status) ||
          (patch.stars !== undefined && patch.stars > 0 && patch.stars !== cur.stars);

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [submateriId]: {
              ...cur,
              ...patch,
              last_reviewed_at:
                patch.last_reviewed_at !== undefined
                  ? patch.last_reviewed_at
                  : shouldStamp
                    ? todayIsoDate()
                    : cur.last_reviewed_at,
            },
          },
        };
      });
    },
    [commitState]
  );

  const markReviewedToday = useCallback(
    (submateriId: string) => {
      updateSubmateri(
        submateriId,
        { last_reviewed_at: todayIsoDate() },
        true
      );
    },
    [updateSubmateri]
  );

  const setWeightedMode = useCallback(
    (weighted: boolean) => {
      commitState((prev) => ({ ...prev, weightedMode: weighted }));
    },
    [commitState]
  );

  const setTargetDate = useCallback(
    (dateIso: string) => {
      commitState((prev) => ({ ...prev, targetDate: dateIso }), dateIso);
    },
    [commitState]
  );

  const setPlanStartDate = useCallback(
    (dateIso: string) => {
      commitState((prev) => ({ ...prev, planStartDate: dateIso }));
    },
    [commitState]
  );

  const reassignWeek = useCallback(
    (taskId: string, week: WeekNumber) => {
      commitState((prev) => ({
        ...prev,
        weekOverrides: {
          ...prev.weekOverrides,
          [taskId]: week,
        },
      }));
    },
    [commitState]
  );

  const toggleSimulationDone = useCallback(
    (simId: string) => {
      commitState((prev) => ({
        ...prev,
        simulationDone: {
          ...prev.simulationDone,
          [simId]: !prev.simulationDone[simId],
        },
      }));
    },
    [commitState]
  );

  const addTryoutLog = useCallback(
    (entry: Omit<SubtestTryoutLog, "id" | "skorPersen" | "skorUtbk">) => {
      const total = Math.max(1, Math.round(entry.total));
      const benar = Math.min(total, Math.max(0, Math.round(entry.benar)));
      const newLog: SubtestTryoutLog = {
        ...entry,
        id: `to-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        benar,
        total,
        skorPersen: Math.round((benar / total) * 100),
        skorUtbk: Math.round((benar / total) * 1000),
      };
      commitState((prev) => ({
        ...prev,
        tryoutLogs: [...prev.tryoutLogs, newLog],
      }));
    },
    [commitState]
  );

  const deleteTryoutLog = useCallback(
    (logId: string) => {
      commitState((prev) => ({
        ...prev,
        tryoutLogs: prev.tryoutLogs.filter((l) => l.id !== logId),
      }));
    },
    [commitState]
  );

  const resetAllProgress = useCallback(() => {
    const fresh = buildDefaultTrackerState(profileTargetDate);
    commitState(() => fresh, fresh.targetDate);
  }, [commitState, profileTargetDate]);

  const importJsonData = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText);
        const clean = sanitizeImportedState(parsed, profileTargetDate);
        commitState(() => clean, clean.targetDate);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Format file JSON tidak valid.",
        };
      }
    },
    [commitState, profileTargetDate]
  );

  const exportJsonString = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const seedDemoProgress = useCallback(() => {
    const today = todayIsoDate();
    const p1Items = UTBK_2026_SUBMATERI.filter((i) => i.priority === "P1").slice(0, 12);
    const sampleLogs: SubtestTryoutLog[] = [
      {
        id: `demo-to-1-${Date.now()}`,
        tanggal: today,
        subtes: "PU",
        benar: 23,
        total: 30,
        waktuMenit: 28,
        kategoriSalah: "Konsep",
        skorPersen: 77,
        skorUtbk: 767,
      },
      {
        id: `demo-to-2-${Date.now()}`,
        tanggal: today,
        subtes: "PK",
        benar: 15,
        total: 20,
        waktuMenit: 20,
        kategoriSalah: "Hitung",
        skorPersen: 75,
        skorUtbk: 750,
      },
      {
        id: `demo-to-3-${Date.now()}`,
        tanggal: today,
        subtes: "LBE",
        benar: 16,
        total: 20,
        waktuMenit: 20,
        kategoriSalah: "Waktu",
        skorPersen: 80,
        skorUtbk: 800,
      },
    ];

    commitState((prev) => {
      const nextProgress = { ...prev.progress };
      p1Items.forEach((item, idx) => {
        nextProgress[item.id] = {
          status: idx < 10 ? "Selesai" : "Sedang",
          stars: idx < 10 ? (idx % 2 === 0 ? 5 : 4) : 3,
          note: idx === 0 ? "Fokus ketelitian aljabar & sifat bilangan." : nextProgress[item.id]?.note ?? "",
          last_reviewed_at: today,
        };
      });
      return {
        ...prev,
        progress: nextProgress,
        tryoutLogs: [...prev.tryoutLogs, ...sampleLogs],
      };
    });
  }, [commitState]);

  // Derived analytics
  const analytics = useMemo(() => {
    const totalStats = computeProgressPct(
      UTBK_2026_SUBMATERI,
      state.progress,
      state.weightedMode
    );

    const tpsItems = UTBK_2026_SUBMATERI.filter((i) =>
      i.clusters.includes("TPS")
    );
    const lbmItems = UTBK_2026_SUBMATERI.filter((i) =>
      i.clusters.includes("LBM")
    );

    const byCluster: Record<
      ClusterCode,
      ReturnType<typeof computeProgressPct>
    > = {
      TPS: computeProgressPct(tpsItems, state.progress, state.weightedMode),
      LBM: computeProgressPct(lbmItems, state.progress, state.weightedMode),
    };

    const sections: SectionCode[] = ["A", "B", "C", "D", "E", "F", "G", "H"];
    const bySection = Object.fromEntries(
      sections.map((sec) => [
        sec,
        computeProgressPct(
          UTBK_2026_SUBMATERI.filter((i) => i.section === sec),
          state.progress,
          state.weightedMode
        ),
      ])
    ) as Record<SectionCode, ReturnType<typeof computeProgressPct>>;

    const priorities: PriorityLevel[] = ["P1", "P2", "P3"];
    const byPriority = Object.fromEntries(
      priorities.map((p) => [
        p,
        computeProgressPct(
          UTBK_2026_SUBMATERI.filter((i) => i.priority === p),
          state.progress,
          false
        ),
      ])
    ) as Record<PriorityLevel, ReturnType<typeof computeProgressPct>>;

    const nextP1 =
      UTBK_2026_SUBMATERI.find(
        (i) =>
          i.priority === "P1" &&
          (state.progress[i.id]?.status ?? i.defaultStatus) === "Sedang"
      ) ??
      UTBK_2026_SUBMATERI.find(
        (i) =>
          i.priority === "P1" &&
          (state.progress[i.id]?.status ?? i.defaultStatus) === "Belum"
      ) ??
      UTBK_2026_SUBMATERI.find(
        (i) => (state.progress[i.id]?.status ?? i.defaultStatus) !== "Selesai"
      ) ??
      null;

    const nowMs = Date.now();
    const reviewQueue = UTBK_2026_SUBMATERI.map((item) => {
      const entry = state.progress[item.id];
      const check = isNeedsReview(item, entry, nowMs);
      return { item, entry, ...check };
    }).filter((r) => r.due);

    return {
      totalStats,
      byCluster,
      bySection,
      byPriority,
      nextP1,
      reviewQueue,
    };
  }, [state.progress, state.weightedMode]);

  return {
    state,
    hydrated,
    analytics,
    updateSubmateri,
    markReviewedToday,
    setWeightedMode,
    setTargetDate,
    setPlanStartDate,
    reassignWeek,
    toggleSimulationDone,
    addTryoutLog,
    deleteTryoutLog,
    resetAllProgress,
    importJsonData,
    exportJsonString,
    seedDemoProgress,
  };
}
