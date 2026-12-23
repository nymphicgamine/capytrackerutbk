"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Flame,
  Languages,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Timer,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GUEST_READONLY_MESSAGE, isGuestUserId } from "@/lib/guest";
import { awardUserRewards } from "@/lib/progression";
import { playSfx } from "@/lib/sfx";
import { resolveProfileUsername } from "@/lib/username";
import {
  BALON_HELIUM_POOL,
  ENGLISH_BREAKFAST_SNIPPETS,
  KBBI_BAKU_PAIRS,
  countHabitCompletions,
  getTodayIsoLocal,
  type DailyHabitLogRow,
  type KbbiBakuPair,
  type UserVocabularyRow,
} from "@/lib/phase3-data";
import type { BurrowData } from "@/lib/types";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelProgressBar,
  useToast,
} from "./ui/PixelUI";
import { PixelShareModal, type SubtestShareStat } from "./PixelShareModal";

const TARGET_SOAL_STEPS = [
  { stage: 1, count: 5, label: "Tahap 1: 5 Soal Pemanasan" },
  { stage: 2, count: 10, label: "Tahap 2: 10 Soal Inti" },
  { stage: 3, count: 20, label: "Tahap 3: 20 Soal Tuntas" },
] as const;

export function HabitsClient({
  data,
  initialLogs,
  initialVocab,
  schemaReady,
  subtestStats,
}: {
  data: BurrowData;
  initialLogs: DailyHabitLogRow[];
  initialVocab: UserVocabularyRow[];
  schemaReady: boolean;
  subtestStats: SubtestShareStat[];
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const userId = data.profile.id;
  const isGuest = Boolean(data.isGuest) || isGuestUserId(userId);
  const todayIso = useMemo(() => getTodayIsoLocal(), []);

  const [logs, setLogs] = useState<DailyHabitLogRow[]>(initialLogs);
  const [vocab, setVocab] = useState<UserVocabularyRow[]>(initialVocab);
  const [dbReady, setDbReady] = useState(schemaReady);
  const [shareOpen, setShareOpen] = useState(false);

  const todayLog: DailyHabitLogRow = useMemo(() => {
    const found = logs.find((l) => l.log_date === todayIso);
    return (
      found ?? {
        user_id: userId,
        log_date: todayIso,
        study_minutes: 0,
        obat_fokus_done: false,
        english_breakfast_done: false,
        balon_helium_done: false,
        anak_tangga_stage: 0,
        anak_tangga_done: false,
      }
    );
  }, [logs, todayIso, userId]);

  /* ---------------- 1. OBAT FOKUS TIMER ---------------- */
  const [timerPresetMins, setTimerPresetMins] = useState<35 | 25 | 5>(35);
  const [secondsLeft, setSecondsLeft] = useState(35 * 60);
  const [running, setRunning] = useState(false);
  const [warmupOfferContinue, setWarmupOfferContinue] = useState(false);
  const [savingHabit, setSavingHabit] = useState<string | null>(null);
  const finishTriggeredRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (running && secondsLeft === 0 && !finishTriggeredRef.current) {
      finishTriggeredRef.current = true;
      setRunning(false);
      if (timerPresetMins === 5) {
        setWarmupOfferContinue(true);
        pushToast("5 Menit Pemanasan selesai! Mau lanjut ke sesi inti?", "success");
      } else {
        void completeObatFokus(timerPresetMins);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, secondsLeft]);

  function selectTimerPreset(mins: 35 | 25 | 5, autoStart = false) {
    setRunning(autoStart);
    setTimerPresetMins(mins);
    setSecondsLeft(mins * 60);
    setWarmupOfferContinue(false);
    finishTriggeredRef.current = false;
  }

  function resetTimer() {
    setRunning(false);
    setSecondsLeft(timerPresetMins * 60);
    setWarmupOfferContinue(false);
    finishTriggeredRef.current = false;
  }

  /* ---------------- SHARED PERSISTENCE HELPERS ---------------- */
  async function persistTodayLog(
    patch: Partial<DailyHabitLogRow>,
    reward?: { xp: number; coins: number; label: string }
  ) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    const merged: DailyHabitLogRow = {
      ...todayLog,
      ...patch,
      user_id: userId,
      log_date: todayIso,
    };

    // Optimistic state update
    setLogs((prev) => {
      const exists = prev.some((l) => l.log_date === todayIso);
      if (exists) {
        return prev.map((l) => (l.log_date === todayIso ? merged : l));
      }
      return [merged, ...prev];
    });

    const supabase = createSupabaseBrowserClient();
    if (dbReady) {
      const { error } = await supabase.from("daily_habit_logs").upsert(
        {
          user_id: userId,
          log_date: todayIso,
          study_minutes: merged.study_minutes,
          obat_fokus_done: merged.obat_fokus_done,
          english_breakfast_done: merged.english_breakfast_done,
          balon_helium_done: merged.balon_helium_done,
          anak_tangga_stage: merged.anak_tangga_stage,
          anak_tangga_done: merged.anak_tangga_done,
        },
        { onConflict: "user_id,log_date" }
      );
      if (error) {
        setDbReady(false);
        pushToast("Mode lokal aktif: jalankan supabase/phase3_migration.sql.", "info");
      }
    }

    if (reward) {
      const res = await awardUserRewards(supabase, userId, reward.xp, reward.coins);
      // Increment streak once per calendar day when first habit completes
      let streakBumped = false;
      if (data.progression.last_study_date !== todayIso) {
        const { error: streakErr } = await supabase
          .from("user_progression")
          .update({
            streak: data.progression.streak + 1,
            last_study_date: todayIso,
          })
          .eq("user_id", userId);
        if (!streakErr) streakBumped = true;
      }
      const levelPart = res.data?.leveledUp ? ` • Naik Level! Lv.${res.data.level}` : "";
      const streakPart = streakBumped ? " • Streak Bertambah!" : "";
      pushToast(
        `${reward.label} selesai! +${reward.xp} XP & +${reward.coins} Koin${levelPart}${streakPart}`,
        "success"
      );
      if (res.data) {
        router.refresh();
      }
    }
  }

  async function completeObatFokus(minutesLogged: number) {
    setSavingHabit("obat");
    try {
      const alreadyDone = todayLog.obat_fokus_done;
      await persistTodayLog(
        {
          study_minutes: todayLog.study_minutes + Math.max(1, minutesLogged),
          obat_fokus_done: true,
        },
        alreadyDone
          ? undefined
          : { xp: 35, coins: 15, label: "Sesi Fokus Capy" }
      );
      if (alreadyDone) {
        pushToast(`+${minutesLogged} menit fokus ditambahkan ke catatan hari ini.`, "success");
      }
    } finally {
      setSavingHabit(null);
    }
  }

  /* ---------------- 2. LITERASI BAHASA INGGRIS (LBE) ---------------- */
  const [snippetIdx, setSnippetIdx] = useState(() => {
    const dayNum = new Date().getDate();
    return dayNum % ENGLISH_BREAKFAST_SNIPPETS.length;
  });
  const snippet = ENGLISH_BREAKFAST_SNIPPETS[snippetIdx];
  const [lbeChoice, setLbeChoice] = useState<number | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [addingVocab, setAddingVocab] = useState(false);

  /* ---------------- 3. KAMUS SAKU KATA BAKU KBBI & FLASHCARD DECK ---------------- */
  const kbbiStorageKey = `capytracker_kbbi_v1:${userId || "guest"}`;
  const kbbiCustomKey = `capytracker_kbbi_custom_v1:${userId || "guest"}`;
  const kbbiDeckKey = `capytracker_kbbi_deck_v1:${userId || "guest"}`;

  const [kbbiSearch, setKbbiSearch] = useState("");
  const [kbbiState, setKbbiState] = useState<
    Record<string, { hafal: boolean; note: string }>
  >({});
  const [customKbbiPairs, setCustomKbbiPairs] = useState<KbbiBakuPair[]>([]);
  const [deckIds, setDeckIds] = useState<string[]>([
    "kbbi-risiko",
    "kbbi-praktik",
    "kbbi-analisis",
    "kbbi-sekadar",
    "kbbi-antre",
  ]);
  const [kbbiTab, setKbbiTab] = useState<"kamus" | "flashcard">("kamus");
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  const [customBaku, setCustomBaku] = useState("");
  const [customTidakBaku, setCustomTidakBaku] = useState("");
  const [customArti, setCustomArti] = useState("");

  useEffect(() => {
    if (isGuest) return;
    try {
      const raw = window.localStorage.getItem(kbbiStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, { hafal: boolean; note: string }>;
        if (parsed && typeof parsed === "object") setKbbiState(parsed);
      }
      const rawCustom = window.localStorage.getItem(kbbiCustomKey);
      if (rawCustom) {
        const parsedCustom = JSON.parse(rawCustom) as KbbiBakuPair[];
        if (Array.isArray(parsedCustom)) setCustomKbbiPairs(parsedCustom);
      }
      const rawDeck = window.localStorage.getItem(kbbiDeckKey);
      if (rawDeck) {
        const parsedDeck = JSON.parse(rawDeck) as string[];
        if (Array.isArray(parsedDeck)) setDeckIds(parsedDeck);
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, [isGuest, kbbiStorageKey, kbbiCustomKey, kbbiDeckKey]);

  const allKbbiPairs = useMemo<KbbiBakuPair[]>(
    () => [...customKbbiPairs, ...KBBI_BAKU_PAIRS],
    [customKbbiPairs]
  );

  function updateKbbiEntry(id: string, patch: Partial<{ hafal: boolean; note: string }>) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    setKbbiState((prev) => {
      const cur = prev[id] ?? { hafal: false, note: "" };
      const next = { ...prev, [id]: { ...cur, ...patch } };
      try {
        window.localStorage.setItem(kbbiStorageKey, JSON.stringify(next));
      } catch {
        // Ignore quota
      }
      return next;
    });
  }

  function toggleFlashcardDeck(pair: KbbiBakuPair) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    setDeckIds((prev) => {
      const exists = prev.includes(pair.id);
      const next = exists ? prev.filter((x) => x !== pair.id) : [pair.id, ...prev];
      try {
        window.localStorage.setItem(kbbiDeckKey, JSON.stringify(next));
      } catch {
        // Ignore quota
      }
      pushToast(
        exists
          ? `"${pair.baku}" dihapus dari Dek Flashcard.`
          : `"${pair.baku}" disimpan ke Dek Flashcard KBBI!`,
        exists ? "info" : "success"
      );
      return next;
    });
  }

  function handleAddCustomKbbi(e: React.FormEvent) {
    e.preventDefault();
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    const baku = customBaku.trim();
    const tidakBaku = customTidakBaku.trim();
    const arti = customArti.trim() || "Kata baku catatan pribadi";
    if (!baku || !tidakBaku) {
      pushToast("Isi kata baku dan tidak bakunya terlebih dahulu.", "info");
      return;
    }
    const newPair: KbbiBakuPair = {
      id: `kbbi-custom-${Date.now()}`,
      baku,
      tidakBaku,
      arti,
    };
    const nextCustom = [newPair, ...customKbbiPairs];
    const nextDeck = [newPair.id, ...deckIds];
    setCustomKbbiPairs(nextCustom);
    setDeckIds(nextDeck);
    setCustomBaku("");
    setCustomTidakBaku("");
    setCustomArti("");
    try {
      window.localStorage.setItem(kbbiCustomKey, JSON.stringify(nextCustom));
      window.localStorage.setItem(kbbiDeckKey, JSON.stringify(nextDeck));
    } catch {
      // Ignore quota
    }
    pushToast(`"${baku} vs ${tidakBaku}" ditambahkan ke Kamus & Flashcard!`, "success");
  }

  const filteredKbbiPairs = useMemo(() => {
    const q = kbbiSearch.trim().toLowerCase();
    if (!q) return allKbbiPairs;
    return allKbbiPairs.filter(
      (p) =>
        p.baku.toLowerCase().includes(q) ||
        p.tidakBaku.toLowerCase().includes(q) ||
        p.arti.toLowerCase().includes(q)
    );
  }, [allKbbiPairs, kbbiSearch]);

  const deckCards = useMemo(() => {
    const byId = new Map(allKbbiPairs.map((p) => [p.id, p]));
    return deckIds.map((id) => byId.get(id)).filter((p): p is KbbiBakuPair => Boolean(p));
  }, [allKbbiPairs, deckIds]);

  const safeCardIdx = deckCards.length > 0 ? cardIdx % deckCards.length : 0;
  const activeFlashcard = deckCards[safeCardIdx] ?? null;

  const kbbiHafalCount = useMemo(
    () => allKbbiPairs.filter((p) => kbbiState[p.id]?.hafal).length,
    [allKbbiPairs, kbbiState]
  );

  async function handleFinishEnglishBreakfast() {
    if (lbeChoice === null) {
      pushToast("Pilih jawaban bacaan LBE terlebih dahulu.", "info");
      return;
    }
    setSavingHabit("english");
    try {
      const alreadyDone = todayLog.english_breakfast_done;
      await persistTodayLog(
        { english_breakfast_done: true },
        alreadyDone ? undefined : { xp: 25, coins: 10, label: "Sarapan Literasi & KBBI" }
      );
    } finally {
      setSavingHabit(null);
    }
  }

  async function handleAddVocab(wordText: string, meaningText: string) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    const w = wordText.trim();
    const m = meaningText.trim();
    if (!w || !m) {
      pushToast("Isi kata / istilah dan artinya.", "info");
      return;
    }
    setAddingVocab(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (dbReady) {
        const { data: inserted, error } = await supabase
          .from("user_vocabulary")
          .insert({ user_id: userId, word: w, meaning: m, mastered: false })
          .select("id, user_id, word, meaning, example_note, mastered, created_at")
          .single<UserVocabularyRow>();
        if (!error && inserted) {
          setVocab((prev) => [inserted, ...prev]);
          setNewWord("");
          setNewMeaning("");
          pushToast(`"${w}" tersimpan di Kamus Saku.`, "success");
          return;
        }
      }
      // Local fallback if migration not yet run
      setVocab((prev) => [
        {
          id: `local-${Date.now()}`,
          user_id: userId,
          word: w,
          meaning: m,
          example_note: "",
          mastered: false,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      setNewWord("");
      setNewMeaning("");
    } finally {
      setAddingVocab(false);
    }
  }

  async function handleToggleHafal(row: UserVocabularyRow) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    const nextVal = !row.mastered;
    setVocab((prev) =>
      prev.map((v) => (v.id === row.id ? { ...v, mastered: nextVal } : v))
    );
    if (dbReady && !row.id.startsWith("local-")) {
      const supabase = createSupabaseBrowserClient();
      await supabase
        .from("user_vocabulary")
        .update({ mastered: nextVal })
        .eq("id", row.id)
        .eq("user_id", userId);
    }
  }

  async function handleDeleteVocab(id: string) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    setVocab((prev) => prev.filter((v) => v.id !== id));
    if (dbReady && !id.startsWith("local-")) {
      const supabase = createSupabaseBrowserClient();
      await supabase
        .from("user_vocabulary")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);
    }
  }

  /* ---------------- 3. BALON HELIUM (3 PU/PK WARM-UP) ---------------- */
  const dailyBalonQuestions = useMemo(() => {
    const start = new Date().getDate() % (BALON_HELIUM_POOL.length - 2);
    return BALON_HELIUM_POOL.slice(start, start + 3);
  }, []);
  const [balonAnswers, setBalonAnswers] = useState<Record<string, number>>({});
  const [balonChecked, setBalonChecked] = useState(false);

  const balonAllAnswered = dailyBalonQuestions.every(
    (q) => balonAnswers[q.id] !== undefined
  );
  const balonCorrectCount = dailyBalonQuestions.filter(
    (q) => balonAnswers[q.id] === q.correctIndex
  ).length;

  async function handleCompleteBalonHelium() {
    if (!balonAllAnswered) {
      pushToast("Jawab ke-3 soal pemanasan PU/PK terlebih dahulu.", "info");
      return;
    }
    setBalonChecked(true);
    setSavingHabit("balon");
    try {
      const alreadyDone = todayLog.balon_helium_done;
      await persistTodayLog(
        { balon_helium_done: true },
        alreadyDone ? undefined : { xp: 25, coins: 10, label: "Pemanasan Logika" }
      );
    } finally {
      setSavingHabit(null);
    }
  }

  /* ---------------- 4. ANAK TANGGA (5 -> 10 -> 20 SOAL) ---------------- */
  async function handleAdvanceAnakTangga(targetStage: number) {
    if (targetStage <= todayLog.anak_tangga_stage) return;
    setSavingHabit("tangga");
    try {
      const finishedAll = targetStage >= 3;
      const alreadyDone = todayLog.anak_tangga_done;
      await persistTodayLog(
        {
          anak_tangga_stage: targetStage,
          anak_tangga_done: finishedAll || alreadyDone,
        },
        finishedAll && !alreadyDone
          ? { xp: 30, coins: 15, label: "Target Soal Harian (20 Soal)" }
          : undefined
      );
      if (!finishedAll) {
        pushToast(`Tahap ${targetStage} Target Soal Harian tercatat! Lanjut ke tahap berikutnya.`, "info");
      }
    } finally {
      setSavingHabit(null);
    }
  }

  /* ---------------- 5. 30-DAY ACTIVITY HEATMAP ---------------- */
  const heatmapDays = useMemo(() => {
    const byDate = new Map(logs.map((l) => [l.log_date, l]));
    const list: Array<{ dateIso: string; label: string; count: number; mins: number }> = [];
    const now = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const iso = getTodayIsoLocal(d);
      const row = byDate.get(iso);
      list.push({
        dateIso: iso,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        count: countHabitCompletions(row),
        mins: row?.study_minutes ?? 0,
      });
    }
    return list;
  }, [logs]);

  const totalMinutes30d = useMemo(
    () => heatmapDays.reduce((acc, d) => acc + d.mins, 0),
    [heatmapDays]
  );

  const habitsDoneToday = countHabitCompletions(todayLog);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const elapsedMins = Math.floor((timerPresetMins * 60 - secondsLeft) / 60);

  return (
    <div className="min-w-0 space-y-3.5 rpg-appear">
      {/* Page Hero */}
      <PixelCard
        title="KEBIASAAN BELAJAR HARIAN"
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <PixelBadge tone="moss">{habitsDoneToday}/4 TUNTAS HARI INI</PixelBadge>
            <PixelButton
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setShareOpen(true)}
            >
              <Share2 className="h-3.5 w-3.5" />
              Unduh Progres Pixel PNG
            </PixelButton>
          </div>
        }
      >
        <div className="space-y-2.5">
          {!dbReady && (
            <div className="border-2 border-[#D97724] bg-[#FAF3E6] px-2.5 py-1.5 text-xs text-[#2D1B10]">
              Tabel Fase 3 belum terdeteksi di Supabase. Jalankan{" "}
              <code className="font-mono font-bold">supabase/phase3_migration.sql</code>{" "}
              di SQL Editor agar progres tersimpan permanen.
            </div>
          )}
          <PixelProgressBar
            value={habitsDoneToday}
            max={4}
            label="Progres 4 Kebiasaan Harian"
            tone="moss"
          />
        </div>
      </PixelCard>

      {/* Grid: Sesi Fokus Capy + Target Soal Harian */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* 1. SESI FOKUS CAPY */}
        <PixelCard
          title="1. SESI FOKUS CAPY"
          subtitle="Timer 35m / 25m / 5m pemanasan."
          badge={
            todayLog.obat_fokus_done ? (
              <PixelBadge tone="moss">SELESAI</PixelBadge>
            ) : (
              <PixelBadge tone="amber">+35 XP • +15c</PixelBadge>
            )
          }
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectTimerPreset(35)}
                  className={`border-2 px-2 py-1 text-xs font-bold cursor-pointer ${
                    timerPresetMins === 35
                      ? "border-[#3B2314] bg-[#3A7D44] text-[#FFFDF9]"
                      : "border-[#3B2314]/40 bg-[#FAF3E6] text-[#2D1B10]"
                  }`}
                >
                  35 Menit
                </button>
                <button
                  type="button"
                  onClick={() => selectTimerPreset(25)}
                  className={`border-2 px-2 py-1 text-xs font-bold cursor-pointer ${
                    timerPresetMins === 25
                      ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9]"
                      : "border-[#3B2314]/40 bg-[#FAF3E6] text-[#2D1B10]"
                  }`}
                >
                  25 Menit
                </button>
                <button
                  type="button"
                  onClick={() => selectTimerPreset(5, true)}
                  className={`border-2 px-2 py-1 text-xs font-bold cursor-pointer ${
                    timerPresetMins === 5
                      ? "border-[#3B2314] bg-[#2D1B10] text-[#E9A825]"
                      : "border-[#3A7D44]/60 bg-[#e7f6e9] text-[#173a1d]"
                  }`}
                >
                  5 Menit Pemanasan
                </button>
              </div>
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                Hari ini: <strong>{todayLog.study_minutes} mnt</strong>
              </span>
            </div>

            {warmupOfferContinue && (
              <div className="border-2 border-[#3A7D44] bg-[#e7f6e9] p-2.5 text-xs text-[#173a1d] space-y-2">
                <p className="font-bold">
                  5 Menit Pemanasan berhasil! Kalau sudah mulai nyaman, lanjutkan sesi inti atau klaim sekarang:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <PixelButton
                    type="button"
                    size="sm"
                    variant="moss"
                    onClick={() => selectTimerPreset(25, true)}
                  >
                    Lanjut 25 Menit
                  </PixelButton>
                  <PixelButton
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => selectTimerPreset(35, true)}
                  >
                    Lanjut 35 Menit
                  </PixelButton>
                  <PixelButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={savingHabit === "obat"}
                    onClick={() => {
                      setWarmupOfferContinue(false);
                      void completeObatFokus(5);
                    }}
                  >
                    Cukup 5m &amp; Klaim
                  </PixelButton>
                </div>
              </div>
            )}

            <div className="flex flex-col items-center justify-center border-2 border-[#3B2314] bg-[#2D1B10] py-3.5 px-3 text-[#FFFDF9]">
              <div className="flex items-center gap-2 text-[11px] text-[#E9A825] font-pixel mb-1">
                <Timer className="h-3.5 w-3.5" />
                <span>
                  {running
                    ? timerPresetMins === 5
                      ? "PEMANASAN 5 MENIT"
                      : "SEDANG FOKUS"
                    : "SIAP MULAI"}
                </span>
              </div>
              <div className="font-pixel text-2xl sm:text-3xl tracking-wider tabular-nums text-[#FFFDF9]">
                {mm}:{ss}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <PixelButton
                type="button"
                variant={running ? "secondary" : "moss"}
                size="sm"
                onClick={() => {
                  finishTriggeredRef.current = false;
                  setWarmupOfferContinue(false);
                  setRunning((r) => !r);
                }}
              >
                {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {running ? "Jeda" : "Mulai"}
              </PixelButton>
              <PixelButton type="button" variant="secondary" size="sm" onClick={resetTimer}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </PixelButton>
              <PixelButton
                type="button"
                variant="primary"
                size="sm"
                loading={savingHabit === "obat"}
                onClick={() => {
                  setRunning(false);
                  setWarmupOfferContinue(false);
                  void completeObatFokus(elapsedMins >= 1 ? elapsedMins : timerPresetMins);
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Catat Selesai
              </PixelButton>
            </div>
          </div>
        </PixelCard>

        {/* 5. TARGET SOAL HARIAN */}
        <PixelCard
          title="5. TARGET SOAL HARIAN"
          subtitle="Bertahap 5 → 10 → 20 soal/hari."
          badge={
            todayLog.anak_tangga_done ? (
              <PixelBadge tone="moss">SELESAI</PixelBadge>
            ) : (
              <PixelBadge tone="amber">+30 XP • +15c</PixelBadge>
            )
          }
        >
          <div className="space-y-2.5">
            {TARGET_SOAL_STEPS.map((step) => {
              const reached = todayLog.anak_tangga_stage >= step.stage;
              const isNext = todayLog.anak_tangga_stage + 1 === step.stage;
              return (
                <div
                  key={step.stage}
                  className={`flex flex-wrap items-center justify-between gap-2 border-2 p-2.5 ${
                    reached
                      ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                      : "rpg-subcard border-[#3B2314]/40 bg-[#FAF3E6]"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 font-pixel text-[9px] ${
                        reached
                          ? "border-[#3A7D44] bg-[#3A7D44] text-[#FFFDF9]"
                          : "border-[#3B2314] bg-[#FFFDF9] text-[#2D1B10]"
                      }`}
                    >
                      {reached ? <Check className="h-3.5 w-3.5" /> : step.count}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{step.label}</p>
                      <p className="text-[11px] opacity-80">
                        {reached
                          ? "Tercapai hari ini"
                          : isNext
                            ? "Target langkah berikutnya"
                            : "Selesaikan tahap sebelumnya dulu"}
                      </p>
                    </div>
                  </div>
                  <PixelButton
                    type="button"
                    size="sm"
                    variant={reached ? "secondary" : "moss"}
                    disabled={reached || (!isNext && step.stage > todayLog.anak_tangga_stage + 1)}
                    loading={savingHabit === "tangga" && isNext}
                    onClick={() => void handleAdvanceAnakTangga(step.stage)}
                  >
                    {reached ? "Tuntas" : `Tandai ${step.count} Soal`}
                  </PixelButton>
                </div>
              );
            })}
            <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)] pt-0.5">
              <TrendingUp className="h-3.5 w-3.5 text-[#3A7D44]" />
              <span>Total target bertahap hari ini: 5 + 10 + 20 = 35 soal terstruktur.</span>
            </div>
          </div>
        </PixelCard>
      </div>

      {/* 2. LITERASI BAHASA INGGRIS (LBE) — SEPARATE CARD */}
      <PixelCard
        title="2. LITERASI BAHASA INGGRIS (LBE)"
        subtitle="Bacaan harian & kosakata pribadi."
        badge={
          todayLog.english_breakfast_done ? (
            <PixelBadge tone="moss">SELESAI</PixelBadge>
          ) : (
            <PixelBadge tone="amber">+25 XP • +10c</PixelBadge>
          )
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {/* Left: LBE Passage + Translation Toggle */}
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3A7D44]">
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>{snippet.title}</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowTranslation((v) => !v)}
                  aria-pressed={showTranslation}
                  className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-bold cursor-pointer ${
                    showTranslation
                      ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9]"
                      : "border-[#3B2314]/40 bg-[#FAF3E6] text-[#2D1B10]"
                  }`}
                >
                  {showTranslation ? (
                    <EyeOff className="h-3 w-3 shrink-0" />
                  ) : (
                    <Eye className="h-3 w-3 shrink-0" />
                  )}
                  <span>
                    {showTranslation ? "Sembunyikan Terjemahan" : "Tampilkan Terjemahan"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSnippetIdx((i) => (i + 1) % ENGLISH_BREAKFAST_SNIPPETS.length);
                    setLbeChoice(null);
                  }}
                  className="border border-[#3B2314]/40 bg-[#FAF3E6] px-2 py-0.5 text-[11px] font-bold text-[#2D1B10] cursor-pointer hover:border-[#3B2314]"
                >
                  Ganti Bacaan
                </button>
              </div>
            </div>

            <blockquote className="rpg-subcard border border-[#5C4033]/40 bg-[#FAF3E6] p-2.5 text-xs leading-relaxed">
              {snippet.passage}
            </blockquote>

            {showTranslation && (
              <div className="border border-[#3A7D44]/60 bg-[#e7f6e9] p-2.5 text-xs leading-relaxed text-[#173a1d]">
                <span className="block font-pixel text-[8px] text-[#23572b] mb-1">
                  TERJEMAHAN INDONESIA:
                </span>
                {snippet.translation}
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-bold">{snippet.question}</p>
              <div className="space-y-1">
                {snippet.options.map((opt, idx) => {
                  const selected = lbeChoice === idx;
                  const showResult = lbeChoice !== null;
                  const isCorrect = idx === snippet.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setLbeChoice(idx)}
                      className={`w-full text-left border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                        showResult && isCorrect
                          ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                          : selected
                            ? "border-[#D97724] bg-[#fde8d7] text-[#2D1B10]"
                            : "rpg-subcard border-[#3B2314]/35 bg-[#FFFDF9]"
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}. {opt}
                    </button>
                  );
                })}
              </div>
              {lbeChoice !== null && (
                <p className="border border-[#3A7D44] bg-[#e7f6e9] p-2 text-xs text-[#173a1d]">
                  {snippet.explanation}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <PixelButton
                type="button"
                variant="moss"
                size="sm"
                loading={savingHabit === "english"}
                onClick={() => void handleFinishEnglishBreakfast()}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {todayLog.english_breakfast_done
                  ? "Sudah Tuntas Hari Ini"
                  : "Klaim Literasi Inggris"}
              </PixelButton>

              <div className="flex flex-wrap gap-1">
                {snippet.featuredVocab.map((fv) => (
                  <button
                    key={fv.word}
                    type="button"
                    onClick={() => void handleAddVocab(fv.word, fv.meaning)}
                    className="inline-flex items-center gap-1 border border-[#3B2314]/40 bg-[#FAF3E6] px-1.5 py-0.5 text-[11px] font-bold text-[#2D1B10] cursor-pointer hover:border-[#3A7D44]"
                  >
                    <Plus className="h-3 w-3 text-[#3A7D44]" />
                    {fv.word}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Bank Kosakata Inggris Pribadi */}
          <div className="min-w-0 space-y-2.5 border-t lg:border-t-0 lg:border-l border-[#5C4033]/35 pt-3 lg:pt-0 lg:pl-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-pixel text-[10px]">BANK KOSAKATA INGGRIS PRIBADI</h3>
              <PixelBadge tone="sky">
                {vocab.filter((v) => v.mastered).length}/{vocab.length} HAFAL
              </PixelBadge>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAddVocab(newWord, newMeaning);
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2"
            >
              <input
                type="text"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Kosakata Inggris (mis. mitigate)"
                className="pixel-input px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={newMeaning}
                onChange={(e) => setNewMeaning(e.target.value)}
                placeholder="Arti bahasa Indonesia"
                className="pixel-input px-2.5 py-1.5 text-xs"
              />
              <PixelButton
                type="submit"
                variant="primary"
                size="sm"
                loading={addingVocab}
                className="sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Simpan Kosakata Inggris
              </PixelButton>
            </form>

            <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
              {vocab.length === 0 ? (
                <p className="text-xs text-[var(--ink-muted)] py-4 text-center">
                  Belum ada kosakata tersimpan. Klik + pada kata di bacaan LBE atau ketik manual.
                </p>
              ) : (
                vocab.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 border px-2.5 py-1.5 text-xs ${
                      item.mastered
                        ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                        : "rpg-subcard border-[#3B2314]/35 bg-[#FAF3E6]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-bold truncate">{item.word}</p>
                      <p className="text-[11px] opacity-85 truncate">
                        {showTranslation
                          ? item.meaning
                          : "Terjemahan disembunyikan (klik Tampilkan Terjemahan)"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleHafal(item)}
                        className={`border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                          item.mastered
                            ? "border-[#3A7D44] bg-[#3A7D44] text-[#FFFDF9]"
                            : "border-[#3B2314] bg-[#FFFDF9] text-[#2D1B10]"
                        }`}
                      >
                        {item.mastered ? "Hafal" : "Belum"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Hapus ${item.word}`}
                        onClick={() => void handleDeleteVocab(item.id)}
                        className="p-1 text-[#c84b31] hover:opacity-80 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </PixelCard>

      {/* 3. KAMUS SAKU KATA BAKU KBBI & FLASHCARD PRIBADI (PBM & LBI) */}
      <PixelCard
        title="3. KAMUS SAKU KBBI & FLASHCARD"
        subtitle={`${allKbbiPairs.length} pasangan EYD V + Dek Flashcard.`}
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <PixelBadge tone="sky">
              <Layers className="h-3 w-3" />
              {deckCards.length} FLASHCARD
            </PixelBadge>
            <PixelBadge tone="moss">
              <Languages className="h-3 w-3" />
              {kbbiHafalCount}/{allKbbiPairs.length} HAFAL
            </PixelBadge>
          </div>
        }
      >
        <div className="space-y-2.5">
          {/* Switcher: Kamus Search vs Dek Flashcard */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5C4033]/35 pb-2.5">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setKbbiTab("kamus")}
                className={`border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                  kbbiTab === "kamus"
                    ? "border-[#3B2314] bg-[#2D1B10] text-[#E9A825]"
                    : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10]"
                }`}
              >
                Kamus ({filteredKbbiPairs.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setKbbiTab("flashcard");
                  setCardFlipped(false);
                }}
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-bold cursor-pointer ${
                  kbbiTab === "flashcard"
                    ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9]"
                    : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10]"
                }`}
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>Dek Flashcard KBBI ({deckCards.length})</span>
              </button>
            </div>
          </div>

          {kbbiTab === "flashcard" ? (
            <div className="space-y-3">
              {activeFlashcard ? (
                <>
                  <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
                    <span className="font-bold">
                      Kartu {safeCardIdx + 1} dari {deckCards.length}
                    </span>
                    <span className="font-semibold">
                      {kbbiState[activeFlashcard.id]?.hafal ? "Status: Sudah Hafal" : "Status: Perlu Latihan"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playSfx("flip");
                      setCardFlipped((f) => !f);
                    }}
                    aria-label="Balik kartu flashcard KBBI"
                    className={`w-full border-2 p-5 text-center cursor-pointer transition-colors ${
                      cardFlipped
                        ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                        : "rpg-subcard border-[#3B2314] bg-[#FAF3E6] text-[#2D1B10] hover:border-[#D97724]"
                    }`}
                  >
                    {!cardFlipped ? (
                      <div className="space-y-2">
                        <p className="font-pixel text-[9px] text-[#D97724]">
                          MANAKAH YANG BAKU MENURUT KBBI?
                        </p>
                        <p className="text-lg sm:text-xl font-bold break-words">
                          {safeCardIdx % 2 === 0
                            ? `${activeFlashcard.baku} atau ${activeFlashcard.tidakBaku}?`
                            : `${activeFlashcard.tidakBaku} atau ${activeFlashcard.baku}?`}
                        </p>
                        <p className="text-[11px] opacity-75">
                          Ketuk kartu untuk membalik dan melihat jawaban resmi
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="font-pixel text-[9px] text-[#23572b]">
                          KATA BAKU RESMI EYD V / KBBI:
                        </p>
                        <p className="text-xl sm:text-2xl font-bold text-[#23572b]">
                          {activeFlashcard.baku}{" "}
                          <span className="text-sm font-normal line-through text-[#c84b31]">
                            ({activeFlashcard.tidakBaku})
                          </span>
                        </p>
                        <p className="text-xs leading-relaxed">
                          {activeFlashcard.arti}
                        </p>
                      </div>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <PixelButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setCardIdx((i) => (i - 1 + deckCards.length) % deckCards.length);
                          setCardFlipped(false);
                        }}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Sebelumnya</span>
                      </PixelButton>
                      <PixelButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setCardIdx((i) => (i + 1) % deckCards.length);
                          setCardFlipped(false);
                        }}
                      >
                        <span>Berikutnya</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </PixelButton>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <PixelButton
                        type="button"
                        variant="moss"
                        size="sm"
                        onClick={() => {
                          updateKbbiEntry(activeFlashcard.id, { hafal: true });
                          pushToast(`"${activeFlashcard.baku}" ditandai Sudah Hafal!`, "success");
                          setCardFlipped(false);
                          setCardIdx((i) => (i + 1) % deckCards.length);
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Sudah Hafal</span>
                      </PixelButton>
                      <PixelButton
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          toggleFlashcardDeck(activeFlashcard);
                          setCardFlipped(false);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Keluarkan</span>
                      </PixelButton>
                    </div>
                  </div>
                </>
              ) : (
                <div className="rpg-subcard border border-[#5C4033]/40 bg-[#FAF3E6] p-5 text-center space-y-2">
                  <p className="text-xs font-bold">Dek Flashcard KBBI masih kosong.</p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Kembali ke tab Kamus lalu klik &quot;+ Simpan ke Flashcard&quot; pada kata yang sering menjebak.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Search + Add Custom KBBI Pair */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#8c583a]" />
                  <input
                    type="text"
                    value={kbbiSearch}
                    onChange={(e) => setKbbiSearch(e.target.value)}
                    placeholder="Cari kata baku, tidak baku, atau artinya (mis. risiko, antre, kuitansi)..."
                    aria-label="Cari kata baku KBBI"
                    className="pixel-input w-full pl-8 pr-3 py-1.5 text-xs"
                  />
                </div>

                <form
                  onSubmit={handleAddCustomKbbi}
                  className="rpg-subcard grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 border border-[#5C4033]/35 bg-[#FAF3E6] p-2"
                >
                  <input
                    type="text"
                    value={customBaku}
                    onChange={(e) => setCustomBaku(e.target.value)}
                    placeholder="Kata baku (mis. apotek)"
                    aria-label="Tambah kata baku kustom"
                    className="pixel-input px-2 py-1 text-xs"
                  />
                  <input
                    type="text"
                    value={customTidakBaku}
                    onChange={(e) => setCustomTidakBaku(e.target.value)}
                    placeholder="Tidak baku (mis. apotik)"
                    aria-label="Tambah kata tidak baku kustom"
                    className="pixel-input px-2 py-1 text-xs"
                  />
                  <div className="flex gap-1.5 sm:col-span-2 lg:col-span-1">
                    <input
                      type="text"
                      value={customArti}
                      onChange={(e) => setCustomArti(e.target.value)}
                      placeholder="Tip singkat (opsional)"
                      aria-label="Arti kata KBBI kustom"
                      className="pixel-input min-w-0 flex-1 px-2 py-1 text-xs"
                    />
                    <PixelButton type="submit" variant="primary" size="sm" className="shrink-0">
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah</span>
                    </PixelButton>
                  </div>
                </form>
              </div>

              <div className="max-h-[420px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredKbbiPairs.map((pair) => {
                  const entry = kbbiState[pair.id] ?? { hafal: false, note: "" };
                  const inDeck = deckIds.includes(pair.id);
                  return (
                    <div
                      key={pair.id}
                      className={`border p-2.5 space-y-1.5 ${
                        entry.hafal
                          ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                          : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold break-words">
                            <span className="text-[#3A7D44]">{pair.baku}</span>{" "}
                            <span className="text-[10px] font-normal opacity-75">vs</span>{" "}
                            <span className="line-through text-[#c84b31]">{pair.tidakBaku}</span>
                          </p>
                          <p className="text-[11px] opacity-80 leading-snug">{pair.arti}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateKbbiEntry(pair.id, { hafal: !entry.hafal })}
                          className={`shrink-0 border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                            entry.hafal
                              ? "border-[#3A7D44] bg-[#3A7D44] text-[#FFFDF9]"
                              : "border-[#3B2314]/50 bg-[#FFFDF9] text-[#2D1B10]"
                          }`}
                        >
                          {entry.hafal ? "Hafal" : "Tandai Hafal"}
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={entry.note}
                          onChange={(e) => updateKbbiEntry(pair.id, { note: e.target.value })}
                          placeholder="Catatan pribadi KBBI..."
                          aria-label={`Catatan KBBI untuk ${pair.baku}`}
                          className="pixel-input min-w-0 flex-1 px-2 py-1 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => toggleFlashcardDeck(pair)}
                          className={`whitespace-nowrap shrink-0 border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                            inDeck
                              ? "border-[#D97724] bg-[#D97724] text-[#FFFDF9]"
                              : "border-[#3B2314]/50 bg-[#FFFDF9] text-[#2D1B10] hover:border-[#D97724]"
                          }`}
                        >
                          {inDeck ? "Di Flashcard" : "+ Simpan ke Flashcard"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </PixelCard>

      {/* 4. PEMANASAN LOGIKA (3 QUICK PU/PK WARM-UP) */}
      <PixelCard
        title="4. PEMANASAN LOGIKA (PU & PK)"
        subtitle="3 soal cepat sebelum belajar inti."
        badge={
          todayLog.balon_helium_done ? (
            <PixelBadge tone="moss">SELESAI</PixelBadge>
          ) : (
            <PixelBadge tone="amber">+25 XP • +10c</PixelBadge>
          )
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {dailyBalonQuestions.map((q, qIdx) => {
              const picked = balonAnswers[q.id];
              return (
                <div
                  key={q.id}
                  className="rpg-subcard border-2 border-[#3B2314]/45 bg-[#FAF3E6] p-2.5 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <PixelBadge tone={q.subtest === "PU" ? "sky" : "amber"}>
                        SOAL {qIdx + 1} • {q.subtest}
                      </PixelBadge>
                    </div>
                    <p className="text-xs leading-relaxed font-semibold">{q.prompt}</p>
                    <div className="space-y-1">
                      {q.options.map((opt, oIdx) => {
                        const isPicked = picked === oIdx;
                        const isCorrect = oIdx === q.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setBalonAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                            }
                            className={`w-full text-left border-2 px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              balonChecked && isCorrect
                                ? "border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                                : balonChecked && isPicked && !isCorrect
                                  ? "border-[#c84b31] bg-[#fde8e3] text-[#5e1b0d]"
                                  : isPicked
                                    ? "border-[#D97724] bg-[#fde8d7] text-[#2D1B10]"
                                    : "border-[#3B2314]/30 bg-[#FFFDF9] text-[#2D1B10]"
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {balonChecked && (
                    <p className="border-t border-[#d9c196] pt-1.5 text-[11px] text-[#5c3a21]">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <PixelButton
              type="button"
              variant="moss"
              size="sm"
              loading={savingHabit === "balon"}
              onClick={() => void handleCompleteBalonHelium()}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Periksa &amp; Klaim Pemanasan
            </PixelButton>
            {balonChecked && (
              <span className="text-xs font-bold text-[#3A7D44]">
                Skor Pemanasan: {balonCorrectCount}/3 benar
              </span>
            )}
          </div>
        </div>
      </PixelCard>

      {/* 5. 30-DAY ACTIVITY HEATMAP */}
      <PixelCard
        title="PETA AKTIVITAS 30 HARI TERAKHIR"
        subtitle={`Total ${totalMinutes30d} menit fokus dalam 30 hari terakhir.`}
        badge={
          <PixelBadge tone="amber">
            <Flame className="h-3 w-3" />
            {data.progression.streak} HARI BERUNTUN
          </PixelBadge>
        }
      >
        <div className="space-y-3">
          <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
            {heatmapDays.map((cell) => {
              const tone =
                cell.count >= 4
                  ? "bg-[#23572b] text-[#FFFDF9] border-[#173a1d]"
                  : cell.count === 3
                    ? "bg-[#3A7D44] text-[#FFFDF9] border-[#23572b]"
                    : cell.count === 2
                      ? "bg-[#72b07a] text-[#173a1d] border-[#3A7D44]"
                      : cell.count === 1 || cell.mins > 0
                        ? "bg-[#c7e6cb] text-[#173a1d] border-[#72b07a]"
                        : "rpg-subcard bg-[#FAF3E6] text-[#6e4e37] border-[#3B2314]/30";
              return (
                <div
                  key={cell.dateIso}
                  title={`${cell.dateIso}: ${cell.count}/4 kebiasaan, ${cell.mins} menit`}
                  className={`border-2 p-1.5 text-center ${tone}`}
                >
                  <div className="font-pixel text-[8px] leading-tight">{cell.label}</div>
                  <div className="mt-1 text-[10px] font-bold">{cell.count}/4</div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6e4e37]">
            <span>Intensitas hijau menunjukkan jumlah kebiasaan harian yang tuntas (0–4).</span>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="font-bold text-[#D97724] underline cursor-pointer"
            >
              Bagikan kartu progres pixel PNG
            </button>
          </div>
        </div>
      </PixelCard>

      <PixelShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        studentName={resolveProfileUsername(data.profile)}
        capyName={data.capybara.capybara_name}
        streak={data.progression.streak}
        level={data.progression.level}
        totalMinutes30d={totalMinutes30d}
        habitsDoneToday={habitsDoneToday}
        fur={data.capybara.equipped_fur}
        accessory={data.capybara.equipped_accessory}
        outfit={data.capybara.equipped_outfit}
        subtestStats={subtestStats}
      />
    </div>
  );
}
