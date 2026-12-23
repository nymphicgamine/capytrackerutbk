"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  GUEST_READONLY_MESSAGE,
  buildGuestQuestionSources,
  isGuestUserId,
} from "@/lib/guest";
import { awardUserRewards } from "@/lib/progression";
import { computeUtbkScore, SUBTEST_REGIONS, type SubtestCode } from "@/lib/utbk-data";
import {
  deleteSourceBinaryFromIdb,
  getSourceBinaryFromIdb,
  saveSourceBinaryToIdb,
} from "@/lib/source-files-idb";
import type {
  GeneratedQuestionRow,
  QuestionSourceRow,
  SourceType,
} from "@/lib/types";
import { PixelIcon } from "./ui/PixelIcons";
import { PixelBadge, PixelButton, PixelCard, useToast } from "./ui/PixelUI";

const OPTION_LETTERS = ["A", "B", "C", "D", "E"] as const;

const SOURCE_TYPE_LABELS: Record<SourceType, string> = {
  pdf: "PDF",
  image: "Image",
  text: "Text/Notes",
  csv_json: "CSV/JSON",
};

function formatTimer(secs: number): string {
  const safe = Math.max(0, secs);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result ?? "");
      const commaIdx = res.indexOf(",");
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function QuestionBankClient({
  userId,
  initialSources,
  schemaReady,
}: {
  userId: string;
  initialSources: QuestionSourceRow[];
  schemaReady: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const isGuest = isGuestUserId(userId);

  // View A: gallery | View B: create | View C: studio
  const [view, setView] = useState<"gallery" | "create" | "studio">("gallery");
  const [sources, setSources] = useState<QuestionSourceRow[]>(initialSources);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // View B: Create New Source Form
  const [newTitle, setNewTitle] = useState("");
  const [newSubtest, setNewSubtest] = useState<SubtestCode>("PU");
  const [newRawText, setNewRawText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [newSourceType, setNewSourceType] = useState<SourceType>("text");
  const [creating, setCreating] = useState(false);

  // View C: Active Source + Question Studio + Practice/CBT Engine
  const [activeSource, setActiveSource] = useState<QuestionSourceRow | null>(
    null
  );
  const [questions, setQuestions] = useState<GeneratedQuestionRow[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [generatingMore, setGeneratingMore] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [studioTab, setStudioTab] = useState<"practice" | "cbt" | "manual">(
    "practice"
  );

  // Manual Question Editor (works offline / without GEMINI_API_KEY)
  const [manualPrompt, setManualPrompt] = useState("");
  const [manualOptions, setManualOptions] = useState<
    [string, string, string, string, string]
  >(["", "", "", "", ""]);
  const [manualCorrect, setManualCorrect] = useState(0);
  const [manualExplanation, setManualExplanation] = useState("");
  const [savingManual, setSavingManual] = useState(false);

  // Practice Mode State
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [practicePicked, setPracticePicked] = useState<Record<string, number>>(
    {}
  );
  const [practiceChecked, setPracticeChecked] = useState<
    Record<string, boolean>
  >({});

  // CBT Exam Mode State
  const [cbtPhase, setCbtPhase] = useState<"setup" | "running" | "result">(
    "setup"
  );
  const [cbtIdx, setCbtIdx] = useState(0);
  const [cbtAnswers, setCbtAnswers] = useState<Record<string, number>>({});
  const [cbtFlagged, setCbtFlagged] = useState<Record<string, boolean>>({});
  const [cbtTotalSecs, setCbtTotalSecs] = useState(0);
  const [cbtRemainingSecs, setCbtRemainingSecs] = useState(0);
  const [submittingCbt, setSubmittingCbt] = useState(false);
  const [cbtResult, setCbtResult] = useState<{
    correct: number;
    total: number;
    score: number;
    durationSecs: number;
  } | null>(null);
  const submittedRef = useRef(false);

  async function openSourceStudio(source: QuestionSourceRow) {
    setActiveSource(source);
    setGenError(null);
    setView("studio");
    setStudioTab("practice");
    setCbtPhase("setup");
    setPracticeIdx(0);
    setPracticePicked({});
    setPracticeChecked({});
    if (isGuest) {
      const guestMap = buildGuestQuestionSources().questionsBySourceId;
      setQuestions(guestMap[source.id] ?? []);
      return;
    }
    setLoadingQuestions(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("generated_questions")
        .select(
          "id, source_id, user_id, subtest, prompt, options, correct_index, explanation, created_at"
        )
        .eq("source_id", source.id)
        .order("created_at", { ascending: true });

      if (error) {
        pushToast(error.message, "error");
        setQuestions([]);
      } else {
        setQuestions((data ?? []) as GeneratedQuestionRow[]);
      }
    } finally {
      setLoadingQuestions(false);
    }
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFile(file);
    if (!newTitle.trim()) {
      setNewTitle(file.name.replace(/\.[^.]+$/, ""));
    }

    const lower = file.name.toLowerCase();
    if (lower.endsWith(".pdf")) {
      setNewSourceType("pdf");
    } else if (/\.(png|jpe?g|webp)$/.test(lower)) {
      setNewSourceType("image");
    } else if (/\.(csv|json)$/.test(lower)) {
      setNewSourceType("csv_json");
      const txt = await file.text();
      setNewRawText(txt.slice(0, 18000));
    } else {
      setNewSourceType("text");
      const txt = await file.text();
      setNewRawText(txt.slice(0, 18000));
    }
  }

  async function runAiGenerationForSource(
    source: QuestionSourceRow,
    fileForMultimodal?: File | null
  ): Promise<GeneratedQuestionRow[]> {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return [];
    }
    setGenError(null);
    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;

    // Limit inline base64 payload to ~8 MB to stay well within Next.js body limits
    const MAX_INLINE_BYTES = 8 * 1024 * 1024;

    try {
      let binaryBlob: Blob | null = fileForMultimodal ?? null;
      let binaryMime = fileForMultimodal?.type ?? "";

      // If regenerating from an existing PDF/Image source, pull cached binary from IndexedDB
      if (
        !binaryBlob &&
        (source.source_type === "pdf" || source.source_type === "image")
      ) {
        const cached = await getSourceBinaryFromIdb(source.id).catch(() => null);
        if (cached) {
          binaryBlob = cached.blob;
          binaryMime = cached.type;
        }
      }

      if (
        binaryBlob &&
        binaryBlob.size <= MAX_INLINE_BYTES &&
        (binaryMime.startsWith("image/") || binaryMime === "application/pdf")
      ) {
        imageBase64 = await blobToBase64(binaryBlob);
        imageMimeType = binaryMime;
      }

      const res = await fetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: source.title,
          subtest: source.subtest,
          rawText: source.raw_text,
          imageBase64,
          imageMimeType,
          count: 5,
        }),
      });

      const rawTextBody = await res.text();
      let json: {
        ok?: boolean;
        error?: string;
        questions?: Array<{
          prompt: string;
          options: [string, string, string, string, string];
          correct_index: number;
          explanation: string;
        }>;
      };

      try {
        json = JSON.parse(rawTextBody);
      } catch {
        const msg = `Server returned HTTP ${res.status} (${rawTextBody.slice(0, 140) || "non-JSON response"}).`;
        setGenError(msg);
        pushToast(msg, "error");
        return [];
      }

      if (!res.ok || !json.ok || !Array.isArray(json.questions) || json.questions.length === 0) {
        const msg =
          json.error ||
          `Failed to generate questions (HTTP ${res.status}). Check GEMINI_API_KEY in .env.local.`;
        setGenError(msg);
        pushToast(msg, "error");
        return [];
      }

      const supabase = createSupabaseBrowserClient();
      const rowsToInsert = json.questions.map((q) => ({
        source_id: source.id,
        user_id: userId,
        subtest: source.subtest,
        prompt: q.prompt,
        options: q.options,
        correct_index: q.correct_index,
        explanation: q.explanation,
      }));

      const { data: inserted, error } = await supabase
        .from("generated_questions")
        .insert(rowsToInsert)
        .select(
          "id, source_id, user_id, subtest, prompt, options, correct_index, explanation, created_at"
        );

      if (error || !inserted) {
        const msg = `Supabase insert failed: ${error?.message ?? "Unknown error"}`;
        setGenError(msg);
        pushToast(msg, "error");
        return [];
      }

      const newCount = source.question_count + inserted.length;
      const { error: countErr } = await supabase
        .from("question_sources")
        .update({ question_count: newCount })
        .eq("id", source.id)
        .select("id")
        .single();

      if (countErr) {
        pushToast(`Questions saved, but count update failed: ${countErr.message}`, "error");
      }

      setSources((prev) =>
        prev.map((s) =>
          s.id === source.id ? { ...s, question_count: newCount } : s
        )
      );
      setActiveSource((prev) =>
        prev && prev.id === source.id
          ? { ...prev, question_count: newCount }
          : prev
      );

      pushToast(`Generated ${inserted.length} UTBK-SNBT 2027 questions!`, "success");
      return inserted as GeneratedQuestionRow[];
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Generate error: ${err.message}`
          : "Network or unexpected error while generating questions.";
      setGenError(msg);
      pushToast(msg, "error");
      return [];
    }
  }

  async function handleCreateSource(e: React.FormEvent) {
    e.preventDefault();
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    if (!schemaReady) {
      pushToast(
        "Run supabase/phase2_complete_migration.sql in Supabase SQL Editor first.",
        "error"
      );
      return;
    }

    const cleanTitle = newTitle.trim();
    if (!cleanTitle) {
      pushToast("Give your study material a title.", "error");
      return;
    }
    if (!newRawText.trim() && !uploadedFile) {
      pushToast("Upload a file or paste study text/notes first.", "error");
      return;
    }

    setCreating(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: created, error } = await supabase
        .from("question_sources")
        .insert({
          user_id: userId,
          title: cleanTitle,
          subtest: newSubtest,
          source_type: newSourceType,
          file_name: uploadedFile?.name ?? null,
          raw_text: newRawText.trim().slice(0, 18000),
          question_count: 0,
        })
        .select(
          "id, user_id, title, subtest, source_type, file_name, raw_text, question_count, best_score, created_at, updated_at"
        )
        .single<QuestionSourceRow>();

      if (error || !created) {
        pushToast(error?.message ?? "Failed to create source.", "error");
        return;
      }

      if (uploadedFile) {
        await saveSourceBinaryToIdb(created.id, uploadedFile).catch(() => {});
      }

      setSources((prev) => [created, ...prev]);
      setActiveSource(created);
      setView("studio");
      setStudioTab("practice");
      setQuestions([]);

      const generated = await runAiGenerationForSource(created, uploadedFile);
      setQuestions(generated);
      if (generated.length === 0) {
        setStudioTab("manual");
      }

      setNewTitle("");
      setNewRawText("");
      setUploadedFile(null);
      setNewSourceType("text");
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteSource(sourceId: string) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    setDeletingId(sourceId);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("question_sources")
        .delete()
        .eq("id", sourceId)
        .eq("user_id", userId)
        .select("id");

      if (error) {
        pushToast(error.message, "error");
        return;
      }

      await deleteSourceBinaryFromIdb(sourceId).catch(() => {});
      setSources((prev) => prev.filter((s) => s.id !== sourceId));
      setConfirmDeleteId(null);
      pushToast("Study source deleted from gallery.", "info");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleAddManualQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    if (!activeSource) return;
    const cleanPrompt = manualPrompt.trim();
    const cleanOpts = manualOptions.map((o) => o.trim());
    if (!cleanPrompt || cleanOpts.some((o) => !o)) {
      pushToast("Fill in the question prompt and all 5 options (A-E).", "error");
      return;
    }

    setSavingManual(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("generated_questions")
        .insert({
          source_id: activeSource.id,
          user_id: userId,
          subtest: activeSource.subtest,
          prompt: cleanPrompt,
          options: cleanOpts,
          correct_index: manualCorrect,
          explanation:
            manualExplanation.trim() || "Review your uploaded study material.",
        })
        .select(
          "id, source_id, user_id, subtest, prompt, options, correct_index, explanation, created_at"
        )
        .single<GeneratedQuestionRow>();

      if (error || !data) {
        pushToast(error?.message ?? "Could not add question.", "error");
        return;
      }

      const nextCount = questions.length + 1;
      await supabase
        .from("question_sources")
        .update({ question_count: nextCount })
        .eq("id", activeSource.id)
        .select("id")
        .single();

      setQuestions((prev) => [...prev, data]);
      setSources((prev) =>
        prev.map((s) =>
          s.id === activeSource.id ? { ...s, question_count: nextCount } : s
        )
      );
      setActiveSource((prev) =>
        prev ? { ...prev, question_count: nextCount } : prev
      );

      setManualPrompt("");
      setManualOptions(["", "", "", "", ""]);
      setManualCorrect(0);
      setManualExplanation("");
      pushToast("Question added to your source!", "success");
    } finally {
      setSavingManual(false);
    }
  }

  const submitCbtExam = useCallback(
    async (autoSubmitted: boolean) => {
      if (submittedRef.current || !activeSource || questions.length === 0) {
        return;
      }
      submittedRef.current = true;
      setSubmittingCbt(true);

      const total = questions.length;
      let correct = 0;
      for (const q of questions) {
        if (cbtAnswers[q.id] === q.correct_index) correct += 1;
      }
      const score = computeUtbkScore(correct, total);
      const durationSecs = Math.max(1, cbtTotalSecs - cbtRemainingSecs);

      setCbtResult({ correct, total, score, durationSecs });
      setCbtPhase("result");

      if (isGuest) {
        pushToast(
          `Preview CBT selesai! Skor ${score}/1000. Masuk akun untuk menyimpan riwayat & klaim XP/Koin.`,
          "info"
        );
        setSubmittingCbt(false);
        return;
      }

      try {
        const supabase = createSupabaseBrowserClient();
        await supabase
          .from("exam_attempts")
          .insert({
            user_id: userId,
            source_id: activeSource.id,
            mode: "cbt",
            subtest: activeSource.subtest,
            total_questions: total,
            correct_count: correct,
            score,
            duration_secs: durationSecs,
            xp_earned: 50,
            coins_earned: 20,
          })
          .select("id")
          .single();

        const nextBest = Math.max(activeSource.best_score ?? 0, score);
        await supabase
          .from("question_sources")
          .update({ best_score: nextBest })
          .eq("id", activeSource.id)
          .select("id")
          .single();

        setSources((prev) =>
          prev.map((s) =>
            s.id === activeSource.id ? { ...s, best_score: nextBest } : s
          )
        );
        setActiveSource((prev) =>
          prev ? { ...prev, best_score: nextBest } : prev
        );

        const rewardRes = await awardUserRewards(supabase, userId, 50, 20);
        const prefix = autoSubmitted
          ? "Time is up! CBT auto-submitted."
          : "CBT Exam complete!";
        pushToast(
          rewardRes.data?.leveledUp
            ? `${prefix} Score ${score}/1000 (+50 XP · +20 Coins · LEVEL UP Lv.${rewardRes.data.level})`
            : `${prefix} Score ${score}/1000 (+50 XP · +20 Coins)`,
          "success"
        );
        router.refresh();
      } finally {
        setSubmittingCbt(false);
      }
    },
    [
      activeSource,
      questions,
      cbtAnswers,
      cbtTotalSecs,
      cbtRemainingSecs,
      isGuest,
      userId,
      pushToast,
      router,
    ]
  );

  useEffect(() => {
    if (cbtPhase !== "running") return;
    if (cbtRemainingSecs <= 0) {
      void submitCbtExam(true);
      return;
    }
    const timer = window.setInterval(() => {
      setCbtRemainingSecs((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cbtPhase, cbtRemainingSecs, submitCbtExam]);

  function startCbtExam() {
    if (questions.length === 0) return;
    const secs = questions.length * 75;
    submittedRef.current = false;
    setCbtIdx(0);
    setCbtAnswers({});
    setCbtFlagged({});
    setCbtTotalSecs(secs);
    setCbtRemainingSecs(secs);
    setCbtResult(null);
    setCbtPhase("running");
  }

  return (
    <div className="space-y-5">
      {!schemaReady && (
        <div
          role="status"
          className="border-3 border-[#8c583a] bg-[#fef3c7] p-3.5 text-xs text-[#3b261c]"
        >
          <p className="font-pixel text-[10px] text-[#8c583a]">
            [SETUP NEEDED] RUN PHASE 2 COMPLETE MIGRATION
          </p>
          <p className="mt-1">
            Run{" "}
            <code className="font-mono font-bold">
              supabase/phase2_complete_migration.sql
            </code>{" "}
            in Supabase SQL Editor to enable your personal Study Materials
            Gallery and AI Question Generator.
          </p>
        </div>
      )}

      {/* ================================================================ */}
      {/* VIEW A: MY STUDY MATERIALS GALLERY (Default Landing View)        */}
      {/* ================================================================ */}
      {view === "gallery" && (
        <PixelCard
          title="MY STUDY MATERIALS GALLERY"
          subtitle="Unggah PDF, gambar, atau catatan untuk buat soal UTBK."
          badge={
            <PixelButton
              type="button"
              variant="moss"
              size="sm"
              onClick={() => setView("create")}
            >
              <PixelIcon name="plus" className="h-3.5 w-3.5" />
              <span>+ CREATE NEW SOURCE</span>
            </PixelButton>
          }
        >
          {sources.length === 0 ? (
            <div className="border-2 border-[#d4be98] bg-[#faf3e6] p-8 text-center">
              <p className="font-pixel text-xs text-[#3b261c]">
                YOUR GALLERY IS CLEAN & EMPTY
              </p>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[#6e4e37]">
                No hardcoded dummy questions here. Upload a PDF, photo of your
                notes, or paste any study summary to build your own AI-powered
                UTBK question bank.
              </p>
              <div className="mt-4">
                <PixelButton
                  type="button"
                  variant="primary"
                  onClick={() => setView("create")}
                >
                  <PixelIcon name="upload" className="h-4 w-4" />
                  <span>+ CREATE FIRST STUDY SOURCE</span>
                </PixelButton>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {sources.map((src) => {
                const isConfirming = confirmDeleteId === src.id;
                return (
                  <article
                    key={src.id}
                    className="flex flex-col justify-between border-3 border-[#3b261c] bg-[#faf3e6] p-4 shadow-[0_3px_0_0_#3b261c]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          <PixelBadge tone="amber">{src.subtest}</PixelBadge>
                          <PixelBadge tone="sky">
                            {SOURCE_TYPE_LABELS[src.source_type]}
                          </PixelBadge>
                        </div>
                        <span className="text-[11px] text-[#6e4e37]">
                          {src.created_at.slice(0, 10)}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-sm sm:text-base font-bold text-[#2a1810]">
                        {src.title}
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#5c3a21]">
                        <span>
                          Questions: <strong>{src.question_count}</strong>
                        </span>
                        <span>
                          Best Score:{" "}
                          <strong>
                            {src.best_score !== null
                              ? `${src.best_score}/1000`
                              : "—"}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e3d2b4] pt-3">
                      <PixelButton
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => void openSourceStudio(src)}
                      >
                        <PixelIcon name="sword" className="h-3.5 w-3.5" />
                        <span>OPEN & GENERATE QUESTIONS</span>
                      </PixelButton>

                      {isConfirming ? (
                        <div className="flex items-center gap-1.5">
                          <PixelButton
                            type="button"
                            variant="danger"
                            size="sm"
                            loading={deletingId === src.id}
                            onClick={() => void handleDeleteSource(src.id)}
                          >
                            CONFIRM DELETE
                          </PixelButton>
                          <PixelButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            CANCEL
                          </PixelButton>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(src.id)}
                          className="pixel-btn inline-flex items-center gap-1 bg-[#fffdf9] px-2.5 py-1.5 text-xs font-bold text-[#9e341e] hover:bg-[#fde8e3] cursor-pointer"
                        >
                          <PixelIcon name="trash" className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </PixelCard>
      )}

      {/* ================================================================ */}
      {/* VIEW B: + CREATE NEW SOURCE                                      */}
      {/* ================================================================ */}
      {view === "create" && (
        <PixelCard
          title="CREATE NEW STUDY SOURCE"
          subtitle="Unggah PDF, gambar, atau tempel catatan materimu."
          badge={
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setView("gallery")}
            >
              &larr; BACK TO GALLERY
            </PixelButton>
          }
        >
          <form onSubmit={handleCreateSource} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="src-title"
                  className="mb-1 block text-xs font-bold text-[#3b261c]"
                >
                  Material Title
                </label>
                <input
                  id="src-title"
                  type="text"
                  required
                  maxLength={120}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Catatan Logaritma & Eksponen Bab 3"
                  className="pixel-input w-full bg-[#FFFDF9] px-3 py-2 text-sm text-[#3B261C] placeholder:text-[#8C583A]/60"
                />
              </div>

              <div>
                <label
                  htmlFor="src-subtest"
                  className="mb-1 block text-xs font-bold text-[#3b261c]"
                >
                  Subtest UTBK
                </label>
                <select
                  id="src-subtest"
                  value={newSubtest}
                  onChange={(e) => setNewSubtest(e.target.value as SubtestCode)}
                  className="pixel-input w-full bg-[#FFFDF9] px-3 py-2 text-sm text-[#3B261C]"
                >
                  {SUBTEST_REGIONS.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.code} — {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-2 border-[#d4be98] bg-[#faf3e6] p-3.5">
              <label
                htmlFor="src-file"
                className="mb-1.5 block text-xs font-bold text-[#3b261c]"
              >
                1. Upload File (.pdf, .txt, .md, .csv, .json, .png, .jpg, .webp)
              </label>
              <input
                id="src-file"
                type="file"
                accept=".pdf,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.webp"
                onChange={(e) => void handleFileSelected(e)}
                className="block w-full text-xs text-[#3b261c] file:mr-3 file:border-2 file:border-[#3b261c] file:bg-[#fffdf9] file:px-3 file:py-1.5 file:font-bold file:text-[#3b261c] cursor-pointer"
              />
              {uploadedFile && (
                <p className="mt-1.5 text-xs font-semibold text-[#2d6336]">
                  Selected: {uploadedFile.name} ({SOURCE_TYPE_LABELS[newSourceType]})
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="src-text"
                className="mb-1 block text-xs font-bold text-[#3b261c]"
              >
                2. Paste Study Text / Notes / Summary
              </label>
              <textarea
                id="src-text"
                rows={7}
                value={newRawText}
                onChange={(e) => setNewRawText(e.target.value)}
                placeholder="Paste your study notes, formulas, or reading passage here..."
                className="pixel-input w-full bg-[#FFFDF9] px-3 py-2 text-xs sm:text-sm text-[#3B261C] placeholder:text-[#8C583A]/60"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#eadcc2] pt-4">
              <PixelButton
                type="button"
                variant="secondary"
                onClick={() => setView("gallery")}
              >
                &larr; BACK TO GALLERY
              </PixelButton>
              <PixelButton type="submit" variant="moss" loading={creating}>
                <PixelIcon name="upload" className="h-4 w-4" />
                <span>SAVE TO GALLERY & GENERATE QUESTIONS</span>
              </PixelButton>
            </div>
          </form>
        </PixelCard>
      )}

      {/* ================================================================ */}
      {/* VIEW C: QUESTION STUDIO & CBT EXAM ENGINE                        */}
      {/* ================================================================ */}
      {view === "studio" && activeSource && (
        <PixelCard
          title={activeSource.title.toUpperCase()}
          subtitle={`${activeSource.subtest} · ${SOURCE_TYPE_LABELS[activeSource.source_type]} · ${questions.length} Questions`}
          badge={
            <div className="flex flex-wrap gap-2">
              <PixelButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCbtPhase("setup");
                  setView("gallery");
                }}
              >
                &larr; BACK TO GALLERY
              </PixelButton>
              <PixelButton
                type="button"
                variant="primary"
                size="sm"
                loading={generatingMore}
                onClick={async () => {
                  setGeneratingMore(true);
                  try {
                    const added = await runAiGenerationForSource(activeSource);
                    if (added.length > 0) {
                      setQuestions((prev) => [...prev, ...added]);
                      if (studioTab === "manual") {
                        setStudioTab("practice");
                      }
                      router.refresh();
                    }
                  } finally {
                    setGeneratingMore(false);
                  }
                }}
              >
                {generatingMore ? "GENERATING..." : "GENERATE MORE QUESTIONS"}
              </PixelButton>
            </div>
          }
        >
          {genError && (
            <div className="mb-4 flex items-start justify-between gap-3 border-2 border-[#a33327] bg-[#fdecea] p-3 text-xs text-[#7a1e16]">
              <div>
                <p className="font-pixel text-[8px] text-[#a33327]">
                  AI GENERATION ERROR
                </p>
                <p className="mt-1 font-semibold">{genError}</p>
              </div>
              <button
                type="button"
                onClick={() => setGenError(null)}
                className="shrink-0 font-pixel text-[8px] text-[#7a1e16] cursor-pointer"
              >
                X
              </button>
            </div>
          )}
          {/* Studio Mode Tabs */}
          <div className="mb-4 flex flex-wrap gap-2 border-b-2 border-[#eadcc2] pb-3">
            <PixelButton
              type="button"
              size="sm"
              variant={studioTab === "practice" ? "primary" : "secondary"}
              onClick={() => setStudioTab("practice")}
            >
              PRACTICE MODE
            </PixelButton>
            <PixelButton
              type="button"
              size="sm"
              variant={studioTab === "cbt" ? "moss" : "secondary"}
              onClick={() => setStudioTab("cbt")}
            >
              CBT EXAM MODE
            </PixelButton>
            <PixelButton
              type="button"
              size="sm"
              variant={studioTab === "manual" ? "primary" : "secondary"}
              onClick={() => setStudioTab("manual")}
            >
              + ADD QUESTION MANUALLY
            </PixelButton>
          </div>

          {loadingQuestions ? (
            <p className="py-6 text-center text-xs text-[#6e4e37]">
              Loading questions for this source...
            </p>
          ) : studioTab === "manual" ? (
            <form onSubmit={handleAddManualQuestion} className="space-y-3">
              <div>
                <label
                  htmlFor="m-prompt"
                  className="mb-1 block text-xs font-bold text-[#3b261c]"
                >
                  Question Prompt
                </label>
                <textarea
                  id="m-prompt"
                  rows={3}
                  required
                  value={manualPrompt}
                  onChange={(e) => setManualPrompt(e.target.value)}
                  placeholder="Tulis soal berdasarkan materi kamu..."
                  className="pixel-input w-full bg-[#FFFDF9] px-3 py-2 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
                />
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {OPTION_LETTERS.map((letter, idx) => (
                  <div key={letter}>
                    <label
                      htmlFor={`m-opt-${letter}`}
                      className="mb-1 block font-pixel text-[9px] text-[#5c3a21]"
                    >
                      OPTION {letter}
                    </label>
                    <input
                      id={`m-opt-${letter}`}
                      type="text"
                      required
                      value={manualOptions[idx]}
                      onChange={(e) =>
                        setManualOptions((prev) => {
                          const copy = [...prev] as [
                            string,
                            string,
                            string,
                            string,
                            string,
                          ];
                          copy[idx] = e.target.value;
                          return copy;
                        })
                      }
                      className="pixel-input w-full bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#3B261C]"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="m-correct"
                    className="mb-1 block text-xs font-bold text-[#3b261c]"
                  >
                    Correct Answer
                  </label>
                  <select
                    id="m-correct"
                    value={manualCorrect}
                    onChange={(e) => setManualCorrect(Number(e.target.value))}
                    className="pixel-input w-full bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#3B261C]"
                  >
                    {OPTION_LETTERS.map((l, idx) => (
                      <option key={l} value={idx}>
                        Option {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="m-exp"
                    className="mb-1 block text-xs font-bold text-[#3b261c]"
                  >
                    Step-by-Step Explanation
                  </label>
                  <input
                    id="m-exp"
                    type="text"
                    value={manualExplanation}
                    onChange={(e) => setManualExplanation(e.target.value)}
                    placeholder="Jelaskan langkah penyelesaian..."
                    className="pixel-input w-full bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
                  />
                </div>
              </div>

              <PixelButton type="submit" variant="moss" loading={savingManual}>
                SAVE QUESTION TO SOURCE
              </PixelButton>
            </form>
          ) : questions.length === 0 ? (
            <div className="border-2 border-[#d4be98] bg-[#faf3e6] p-6 text-center text-xs text-[#6e4e37]">
              No questions in this source yet. Click{" "}
              <strong>Generate More Questions</strong> (requires{" "}
              <code>GEMINI_API_KEY</code> in <code>.env.local</code>) or switch
              to <strong>+ Add Question Manually</strong>.
            </div>
          ) : studioTab === "practice" ? (
            /* PRACTICE MODE */
            (() => {
              const q =
                questions[Math.min(practiceIdx, Math.max(0, questions.length - 1))];
              const picked = practicePicked[q.id];
              const isChecked = Boolean(practiceChecked[q.id]);
              return (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#5c3a21]">
                      Question {practiceIdx + 1} of {questions.length}
                    </span>
                    <div className="flex gap-2">
                      <PixelButton
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={practiceIdx === 0}
                        onClick={() => setPracticeIdx((i) => Math.max(0, i - 1))}
                      >
                        PREV
                      </PixelButton>
                      <PixelButton
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={practiceIdx >= questions.length - 1}
                        onClick={() =>
                          setPracticeIdx((i) =>
                            Math.min(questions.length - 1, i + 1)
                          )
                        }
                      >
                        NEXT
                      </PixelButton>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base font-semibold leading-relaxed text-[#2a1810]">
                    {q.prompt}
                  </p>

                  <div className="space-y-2">
                    {q.options.map((opt, idx) => {
                      const isSelected = picked === idx;
                      const isCorrectOpt = idx === q.correct_index;
                      let tone =
                        "border-[#c9b393] bg-[#faf3e6] text-[#2a1810] hover:border-[#3b261c]";
                      if (isChecked) {
                        if (isCorrectOpt) {
                          tone =
                            "border-[#2d6336] bg-[#c7e6cb] font-bold text-[#173a1d]";
                        } else if (isSelected) {
                          tone =
                            "border-[#9e341e] bg-[#fde8e3] font-bold text-[#5e1b0d]";
                        }
                      } else if (isSelected) {
                        tone =
                          "border-[#3b261c] bg-[#ffd166] font-bold text-[#2a1810]";
                      }
                      return (
                        <button
                          key={OPTION_LETTERS[idx]}
                          type="button"
                          disabled={isChecked}
                          onClick={() =>
                            setPracticePicked((prev) => ({
                              ...prev,
                              [q.id]: idx,
                            }))
                          }
                          className={`flex w-full items-start gap-3 border-2 px-3.5 py-2.5 text-left text-xs sm:text-sm cursor-pointer ${tone}`}
                        >
                          <span className="font-pixel text-[10px]">
                            {OPTION_LETTERS[idx]}.
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <PixelButton
                    type="button"
                    variant="moss"
                    disabled={picked === undefined || isChecked}
                    onClick={() =>
                      setPracticeChecked((prev) => ({ ...prev, [q.id]: true }))
                    }
                  >
                    <PixelIcon name="check" className="h-4 w-4" />
                    <span>CHECK ANSWER</span>
                  </PixelButton>

                  {isChecked && (
                    <div className="border-2 border-[#3b261c] bg-[#fffdf9] p-4 text-xs sm:text-sm">
                      <p className="font-pixel text-[10px] text-[#4e8b57]">
                        EXPLANATION (KEY: {OPTION_LETTERS[q.correct_index]})
                      </p>
                      <p className="mt-2 leading-relaxed text-[#2a1810]">
                        {q.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })()
          ) : cbtPhase === "setup" ? (
            /* CBT SETUP */
            <div className="border-3 border-[#3b261c] bg-[#faf3e6] p-5">
              <h3 className="font-pixel text-xs text-[#3b261c]">
                CBT SIMULATION — {questions.length} QUESTIONS
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-[#5c3a21]">
                Timer: <strong>{formatTimer(questions.length * 75)}</strong> ·
                Auto-submits at 00:00 · Saves score to{" "}
                <code>exam_attempts</code> + updates Best Score · Reward:{" "}
                <strong>+50 XP & +20 Coins</strong>.
              </p>
              <div className="mt-4">
                <PixelButton type="button" variant="moss" onClick={startCbtExam}>
                  <PixelIcon name="clock" className="h-4 w-4" />
                  <span>START CBT EXAM</span>
                </PixelButton>
              </div>
            </div>
          ) : cbtPhase === "running" && questions[cbtIdx] ? (
            /* CBT RUNNING */
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                <div className="flex items-center justify-between border-2 border-[#3b261c] bg-[#3b261c] px-3.5 py-2 text-[#fffdf9]">
                  <span className="font-pixel text-[10px]">
                    NO. {cbtIdx + 1} / {questions.length}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-pixel text-[10px] ${
                      cbtRemainingSecs <= 60
                        ? "border-[#ffd166] bg-[#c84b31] text-[#fffdf9]"
                        : "border-[#8c583a] bg-[#261710] text-[#ffd166]"
                    }`}
                  >
                    <PixelIcon name="clock" className="h-3.5 w-3.5" />
                    <span>{formatTimer(cbtRemainingSecs)}</span>
                  </span>
                </div>

                <p className="text-sm sm:text-base font-semibold leading-relaxed text-[#2a1810]">
                  {questions[cbtIdx].prompt}
                </p>

                <div className="space-y-2">
                  {questions[cbtIdx].options.map((opt, idx) => {
                    const qId = questions[cbtIdx].id;
                    const selected = cbtAnswers[qId] === idx;
                    return (
                      <button
                        key={OPTION_LETTERS[idx]}
                        type="button"
                        onClick={() =>
                          setCbtAnswers((prev) => ({ ...prev, [qId]: idx }))
                        }
                        className={`flex w-full items-start gap-3 border-2 px-3.5 py-2.5 text-left text-xs sm:text-sm cursor-pointer ${
                          selected
                            ? "border-[#3b261c] bg-[#ffd166] font-bold text-[#2a1810]"
                            : "border-[#c9b393] bg-[#faf3e6] text-[#2a1810]"
                        }`}
                      >
                        <span className="font-pixel text-[10px]">
                          {OPTION_LETTERS[idx]}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#eadcc2] pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      const qId = questions[cbtIdx].id;
                      setCbtFlagged((prev) => ({ ...prev, [qId]: !prev[qId] }));
                    }}
                    className={`pixel-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      cbtFlagged[questions[cbtIdx].id]
                        ? "bg-[#ffd166] text-[#3b261c]"
                        : "bg-[#faf3e6] text-[#3b261c]"
                    }`}
                  >
                    <PixelIcon name="flag" className="h-3.5 w-3.5" />
                    <span>
                      {cbtFlagged[questions[cbtIdx].id]
                        ? "Flagged"
                        : "Flag for Review"}
                    </span>
                  </button>

                  <div className="flex gap-2">
                    <PixelButton
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={cbtIdx === 0}
                      onClick={() => setCbtIdx((i) => Math.max(0, i - 1))}
                    >
                      PREV
                    </PixelButton>
                    <PixelButton
                      type="button"
                      size="sm"
                      variant="primary"
                      disabled={cbtIdx >= questions.length - 1}
                      onClick={() =>
                        setCbtIdx((i) => Math.min(questions.length - 1, i + 1))
                      }
                    >
                      NEXT
                    </PixelButton>
                  </div>
                </div>
              </div>

              <aside className="space-y-3 border-2 border-[#3b261c] bg-[#faf3e6] p-3.5 lg:col-span-4">
                <p className="font-pixel text-[9px] text-[#3b261c]">
                  QUESTION NAVIGATOR
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {questions.map((q, idx) => {
                    const answered = cbtAnswers[q.id] !== undefined;
                    const flagged = Boolean(cbtFlagged[q.id]);
                    const cell = flagged
                      ? "border-[#c84b31] bg-[#ffd166] text-[#3b261c]"
                      : answered
                        ? "border-[#2d6336] bg-[#c7e6cb] text-[#173a1d]"
                        : "border-[#8c583a] bg-[#fffdf9] text-[#3b261c]";
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCbtIdx(idx)}
                        className={`border-2 py-1.5 font-pixel text-[9px] cursor-pointer ${cell} ${
                          idx === cbtIdx ? "ring-2 ring-[#3b261c]" : ""
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <PixelButton
                  type="button"
                  variant="moss"
                  size="sm"
                  loading={submittingCbt}
                  className="w-full"
                  onClick={() => void submitCbtExam(false)}
                >
                  SUBMIT CBT EXAM
                </PixelButton>
              </aside>
            </div>
          ) : cbtResult ? (
            /* CBT RESULT */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 border-3 border-[#2d6336] bg-[#e7f6e9] p-4 text-[#173a1d]">
                <div>
                  <p className="font-pixel text-[10px]">CBT EXAM RESULT</p>
                  <p className="mt-1 font-retro text-3xl font-bold">
                    {cbtResult.score} / 1000
                  </p>
                  <p className="text-xs">
                    {cbtResult.correct}/{cbtResult.total} correct · Time{" "}
                    {formatTimer(cbtResult.durationSecs)} · +50 XP & +20 Coins
                  </p>
                </div>
                <PixelButton
                  type="button"
                  variant="primary"
                  onClick={() => setCbtPhase("setup")}
                >
                  RETAKE CBT
                </PixelButton>
              </div>

              <div className="space-y-3">
                {questions.map((q, idx) => {
                  const picked = cbtAnswers[q.id];
                  const ok = picked === q.correct_index;
                  return (
                    <article
                      key={q.id}
                      className="border-2 border-[#3b261c] bg-[#faf3e6] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-pixel text-[9px]">
                          NO. {idx + 1}
                        </span>
                        <PixelBadge tone={ok ? "moss" : "berry"}>
                          {ok ? "CORRECT" : "REVIEW"}
                        </PixelBadge>
                      </div>
                      <p className="mt-1.5 font-semibold text-[#2a1810]">
                        {q.prompt}
                      </p>
                      <p className="mt-1 text-[#5c3a21]">
                        Your answer:{" "}
                        <strong>
                          {picked !== undefined ? OPTION_LETTERS[picked] : "None"}
                        </strong>{" "}
                        · Key: <strong>{OPTION_LETTERS[q.correct_index]}</strong>
                      </p>
                      <p className="mt-1.5 border-t border-[#e3d2b4] pt-1.5">
                        {q.explanation}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : null}
        </PixelCard>
      )}
    </div>
  );
}
