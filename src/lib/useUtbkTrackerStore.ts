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
    targetDate: initialTargetDate || "2027-04-20",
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

export function useUtbkTrackerStore(
  userId: string,
  profileTargetDate?: string | null
) {
  const isGuest = !userId || userId === "guest";
  const storageKey = `capytracker_utbk2026_v1:${userId || "guest"}`;
  const [state, setState] = useState<UtbkTrackerState>(() => {
    const base = buildDefaultTrackerState(profileTargetDate);
    if (!isGuest) return base;
    return {
      ...base,
      tryoutLogs: [
        {
          id: "guest-to-1",
          tanggal: "2026-12-08",
          subtes: "PU",
          benar: 21,
          total: 30,
          waktuMenit: 28,
          kategoriSalah: "Konsep",
          skorPersen: 70,
          skorUtbk: 700,
        },
        {
          id: "guest-to-2",
          tanggal: "2026-12-15",
          subtes: "LBE",
          benar: 16,
          total: 20,
          waktuMenit: 27,
          kategoriSalah: "Waktu",
          skorPersen: 80,
          skorUtbk: 800,
        },
        {
          id: "guest-to-3",
          tanggal: "2026-12-20",
          subtes: "PU",
          benar: 24,
          total: 30,
          waktuMenit: 29,
          kategoriSalah: "Hitung",
          skorPersen: 80,
          skorUtbk: 800,
        },
      ],
    };
  });
  const [hydrated, setHydrated] = useState(false);
  const syncTimerRef = useRef<number | null>(null);

  // Hydrate from localStorage first, then merge remote Supabase study_plans.config.utbk2026 if available
  useEffect(() => {
    if (isGuest) {
      setHydrated(true);
      return;
    }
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

  // Always-latest state so commitState can compute `next` once and run side effects
  // outside the setState updater (updaters must stay pure: StrictMode runs them twice,
  // and dispatching events inside one updates other components mid-render).
  const stateRef = useRef(state);
  stateRef.current = state;

  const commitState = useCallback(
    (
      updater: (prev: UtbkTrackerState) => UtbkTrackerState,
      changedTargetDate?: string
    ) => {
      if (isGuest) return;
      const next = updater(stateRef.current);
      stateRef.current = next;
      setState(next);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // Ignore quota error
      }
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: next }));
      persistRemote(next, changedTargetDate);
    },
    [isGuest, storageKey, persistRemote]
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
  };
}
