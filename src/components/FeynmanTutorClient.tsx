"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  History,
  MessageSquare,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Plus,
  Radio,
  Send,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GUEST_READONLY_MESSAGE, isGuestUserId } from "@/lib/guest";
import { awardUserRewards } from "@/lib/progression";
import { UTBK_2026_SUBMATERI } from "@/data/utbk2026Data";
import {
  FEYNMAN_SUBTESTS,
  type FeynmanMessage,
  type FeynmanSessionRow,
} from "@/lib/phase3-data";
import type { MapuEvaluation, MasteryLevel } from "@/lib/mapu-grading";
import {
  BrowserMapuVoiceTransport,
  GeminiLiveCallTransport,
  getVoiceSupport,
  type MapuVoiceEngine,
  type MapuVoiceState,
} from "@/lib/mapu-voice";
import type { BurrowData } from "@/lib/types";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";
import { PixelBadge, PixelButton, PixelCard, useToast } from "./ui/PixelUI";

const MASTERY_TONE: Record<MasteryLevel, "berry" | "amber" | "sky" | "moss"> = {
  "Belum Paham": "berry",
  "Mulai Paham": "amber",
  "Cukup Kuat": "sky",
  Mantap: "moss",
};

function RubricCard({
  evaluation,
  defaultOpen,
}: {
  evaluation: MapuEvaluation;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { rubricBreakdown } = evaluation;
  const rows = [
    { label: "Ketepatan Konsep", val: rubricBreakdown.accuracy },
    { label: "Kelengkapan Poin", val: rubricBreakdown.completeness },
    { label: "Kejelasan Bahasa", val: rubricBreakdown.clarity },
    { label: "Contoh / Analogi", val: rubricBreakdown.example },
  ];

  return (
    <div className="mt-2.5 border border-[#5C4033]/25 bg-[#FFFDF9] rpg-surface p-2.5 sm:p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold tabular-nums text-[var(--ink-primary)]">
            {evaluation.overallScore}/100
          </span>
          <PixelBadge tone={MASTERY_TONE[evaluation.masteryLevel]}>
            {evaluation.masteryLevel.toUpperCase()}
          </PixelBadge>
        </div>
        <button
          type="button"
          onClick={() => setOpen((p) => !p)}
          aria-expanded={open}
          className="inline-flex min-h-[34px] items-center gap-1 px-2 text-xs font-semibold text-[#6e4e37] hover:text-[#2D1B10] cursor-pointer"
        >
          <span>{open ? "Tutup Rubrik" : "Lihat Rubrik"}</span>
          {open ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {open && (
        <div className="space-y-3 border-t border-[#5C4033]/15 pt-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {rows.map((r) => {
              const pct = Math.min(100, Math.round((r.val / 25) * 100));
              return (
                <div key={r.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--ink-muted)]">
                      {r.label}
                    </span>
                    <span className="font-bold tabular-nums">{r.val}/25</span>
                  </div>
                  <div className="h-2 w-full bg-[#ead7b5]/80 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        r.val >= 20
                          ? "bg-[#3A7D44]"
                          : r.val >= 14
                            ? "bg-[#D97724]"
                            : "bg-[#c84b31]"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {evaluation.misconceptions.length > 0 && (
            <div className="border-l-2 border-[#c84b31] bg-[#fde8e3]/60 px-2.5 py-2 space-y-1 text-[#5e1b0d]">
              <p className="inline-flex items-center gap-1 font-bold">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Miskonsepsi Terdeteksi</span>
              </p>
              <ul className="list-disc pl-4 space-y-0.5 leading-relaxed">
                {evaluation.misconceptions.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.missingConcepts.length > 0 && (
            <div className="border-l-2 border-[#D97724] bg-[#FAF3E6] rpg-subcard px-2.5 py-2 space-y-1">
              <p className="font-bold text-[#8c4b14]">Konsep yang Masih Terlewat</p>
              <ul className="list-disc pl-4 space-y-0.5 text-[var(--ink-primary)] leading-relaxed">
                {evaluation.missingConcepts.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.nextFollowUpQuestion && (
            <div className="border-l-2 border-[#3A7D44] bg-[#e7f6e9]/70 px-2.5 py-2 space-y-0.5 text-[#173a1d]">
              <p className="inline-flex items-center gap-1 font-bold">
                <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Pertanyaan Lanjutan Mapu</span>
              </p>
              <p className="leading-relaxed">{evaluation.nextFollowUpQuestion}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FeynmanTutorClient({
  data,
  initialSessions,
  schemaReady,
  initialVoiceMode = false,
}: {
  data: BurrowData;
  initialSessions: FeynmanSessionRow[];
  schemaReady: boolean;
  initialVoiceMode?: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const userId = data.profile.id;
  const isGuest = Boolean(data.isGuest) || isGuestUserId(userId);

  const [sessions, setSessions] = useState<FeynmanSessionRow[]>(initialSessions);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    initialSessions[0]?.id ?? null
  );
  const [subtest, setSubtest] = useState<string>(
    initialSessions[0]?.subtest ?? "PU"
  );
  const [topic, setTopic] = useState<string>(initialSessions[0]?.topic ?? "");
  const [messages, setMessages] = useState<FeynmanMessage[]>(
    initialSessions[0]?.messages ?? []
  );
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [dbReady, setDbReady] = useState(schemaReady);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Instant Voice Assistant state (ChatGPT-style hands-free live call)
  const [voiceMode, setVoiceMode] = useState(initialVoiceMode);
  const [callActive, setCallActive] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [voiceEngine, setVoiceEngine] = useState<MapuVoiceEngine>(null);
  const [voiceState, setVoiceState] = useState<MapuVoiceState>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveUserCaption, setLiveUserCaption] = useState("");
  const [liveMapuCaption, setLiveMapuCaption] = useState("");
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [voiceSupport, setVoiceSupport] = useState({
    stt: false,
    tts: false,
    webAudio: false,
  });

  const browserTransportRef = useRef<BrowserMapuVoiceTransport | null>(null);
  const geminiLiveRef = useRef<GeminiLiveCallTransport | null>(null);
  const callActiveRef = useRef(callActive);
  const micMutedRef = useRef(micMuted);
  const voiceModeRef = useRef(voiceMode);
  const voiceEngineRef = useRef(voiceEngine);
  const subtestRef = useRef(subtest);
  const topicRef = useRef(topic);
  const messagesRef = useRef(messages);
  const activeSessionIdRef = useRef(activeSessionId);

  callActiveRef.current = callActive;
  micMutedRef.current = micMuted;
  voiceModeRef.current = voiceMode;
  voiceEngineRef.current = voiceEngine;
  subtestRef.current = subtest;
  topicRef.current = topic;
  messagesRef.current = messages;
  activeSessionIdRef.current = activeSessionId;

  const topicSuggestions = useMemo(
    () =>
      UTBK_2026_SUBMATERI.filter((item) =>
        item.subtests.includes(subtest as never)
      ).slice(0, 30),
    [subtest]
  );

  const latestEval = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i]?.evaluation) return messages[i].evaluation!;
    }
    return null;
  }, [messages]);

  const langForSubtest = useCallback(
    (code: string) => (code === "LBE" ? "en-US" : "id-ID"),
    []
  );

  const persistSessionMessages = useCallback(
    async (
      fullMessages: FeynmanMessage[],
      effectiveTopic: string,
      stars: number,
      summaryFeedback: string,
      evaluation?: MapuEvaluation | null
    ) => {
      if (isGuest || !dbReady) return;
      const curId = activeSessionIdRef.current;
      const isBrandNew = !curId;
      let savedNew = false;

      try {
        const supabase = createSupabaseBrowserClient();
        if (curId && !curId.startsWith("local-")) {
          const { data: updated, error } = await supabase
            .from("feynman_sessions")
            .update({
              subtest: subtestRef.current,
              topic: effectiveTopic,
              messages: fullMessages,
              stars,
              summary_feedback: summaryFeedback,
            })
            .eq("id", curId)
            .eq("user_id", userId)
            .select(
              "id, user_id, subtest, topic, messages, stars, summary_feedback, created_at, updated_at"
            )
            .single<FeynmanSessionRow>();
          if (!error && updated) {
            setSessions((prev) =>
              prev.map((s) => (s.id === updated.id ? updated : s))
            );
          }
        } else {
          const { data: inserted, error } = await supabase
            .from("feynman_sessions")
            .insert({
              user_id: userId,
              subtest: subtestRef.current,
              topic: effectiveTopic,
              messages: fullMessages,
              stars,
              summary_feedback: summaryFeedback,
            })
            .select(
              "id, user_id, subtest, topic, messages, stars, summary_feedback, created_at, updated_at"
            )
            .single<FeynmanSessionRow>();
          if (!error && inserted) {
            setActiveSessionId(inserted.id);
            activeSessionIdRef.current = inserted.id;
            setSessions((prev) => [inserted, ...prev]);
            savedNew = true;
          } else if (error) {
            setDbReady(false);
          }
        }

        if (isBrandNew && savedNew) {
          const reward = await awardUserRewards(supabase, userId, 20, 10);
          if (reward.data) {
            const scoreLabel = evaluation
              ? `${evaluation.overallScore}/100 (${evaluation.masteryLevel})`
              : `${stars}/5`;
            pushToast(
              `Evaluasi Mapu: ${scoreLabel} • +20 XP & +10 Koin`,
              "success"
            );
            router.refresh();
          }
        }
      } catch {
        // Ignore transient persistence errors during active conversation
      }
    },
    [dbReady, isGuest, pushToast, router, userId]
  );

  // Background non-blocking rubric evaluation for Gemini Live native audio turns
  const runBackgroundRubricForLiveTurn = useCallback(
    async (userSpoken: string, fullMessagesSnapshot: FeynmanMessage[]) => {
      if (isGuest || userSpoken.trim().length < 18) return;
      const effectiveTopic =
        topicRef.current.trim() ||
        userSpoken.split(/[.?!,\n]/)[0]?.trim().slice(0, 64) ||
        `Konsep ${subtestRef.current}`;

      if (!topicRef.current.trim()) {
        setTopic(effectiveTopic);
      }

      try {
        const res = await fetch("/api/feynman", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subtest: subtestRef.current,
            topic: effectiveTopic,
            explanation: userSpoken,
            voiceMode: true,
            history: fullMessagesSnapshot
              .slice(0, -2)
              .map((m) => ({ role: m.role, content: m.content })),
          }),
        });
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          stars?: number;
          summaryFeedback?: string;
          evaluation?: MapuEvaluation;
        } | null;
        if (!res.ok || !json?.ok || !json.evaluation) return;

        const stars = json.stars ?? 3;
        let updatedMessages: FeynmanMessage[] = [];
        setMessages((prev) => {
          const copy = [...prev];
          for (let i = copy.length - 1; i >= 0; i -= 1) {
            if (copy[i]?.role === "assistant" && !copy[i]?.evaluation) {
              copy[i] = {
                ...copy[i],
                stars,
                evaluation: json.evaluation ?? null,
              };
              break;
            }
          }
          updatedMessages = copy;
          return copy;
        });

        if (updatedMessages.length > 0) {
          await persistSessionMessages(
            updatedMessages,
            effectiveTopic,
            stars,
            json.summaryFeedback ?? "",
            json.evaluation
          );
        }
      } catch {
        // Silent background helper — never disrupts live voice stream
      }
    },
    [isGuest, persistSessionMessages]
  );

  const submitExplanation = useCallback(
    async (rawExplanation: string, fromVoice: boolean) => {
      if (isGuest) {
        pushToast(GUEST_READONLY_MESSAGE, "info");
        return;
      }
      const cleanText = rawExplanation.trim();
      const cleanTopic =
        topicRef.current.trim() ||
        (fromVoice && cleanText
          ? cleanText.split(/[.?!,\n]/)[0]?.trim().slice(0, 64) ||
            `Diskusi ${subtestRef.current}`
          : "");

      if (!cleanTopic) {
        pushToast(
          "Isi dulu konsep atau topik yang mau kamu jelaskan ke Mapu.",
          "info"
        );
        return;
      }
      if (!cleanText) {
        if (!fromVoice) {
          pushToast("Ketik penjelasanmu untuk Mapu.", "info");
        }
        return;
      }

      if (!topicRef.current.trim()) {
        setTopic(cleanTopic);
      }

      setSending(true);
      setLiveUserCaption("");
      if (fromVoice) setVoiceState("thinking");

      const prevMessages = messagesRef.current;
      const userMsg: FeynmanMessage = {
        role: "user",
        content: cleanText,
        createdAt: new Date().toISOString(),
      };
      const nextHistory = [...prevMessages, userMsg];
      setMessages(nextHistory);
      if (!fromVoice) setInputText("");

      try {
        const res = await fetch("/api/feynman", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subtest: subtestRef.current,
            topic: cleanTopic,
            explanation: cleanText,
            voiceMode: fromVoice || voiceModeRef.current,
            history: prevMessages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });
        const json = ((await res.json().catch(() => null)) ?? { ok: false }) as {
          ok: boolean;
          inferredTopic?: string;
          reply?: string;
          stars?: number;
          summaryFeedback?: string;
          evaluation?: MapuEvaluation;
          error?: string;
        };

        if (!res.ok || !json.ok || !json.reply) {
          pushToast(json.error ?? "Mapu sedang sibuk. Coba lagi ya.", "error");
          setMessages(prevMessages);
          if (!fromVoice) setInputText(cleanText);
          setVoiceState("idle");
          return;
        }

        const stars = json.stars ?? 3;
        const assistantMsg: FeynmanMessage = {
          role: "assistant",
          content: json.reply,
          stars,
          evaluation: json.evaluation ?? null,
          createdAt: new Date().toISOString(),
        };
        const fullMessages = [...nextHistory, assistantMsg];
        setMessages(fullMessages);

        // In Hands-Free Fallback Voice Call: speak immediately, then auto-listen for next turn!
        if ((fromVoice || callActiveRef.current) && !micMutedRef.current) {
          const lang = langForSubtest(subtestRef.current);
          setLiveMapuCaption(json.reply);
          browserTransportRef.current?.speak(json.reply, lang, () => {
            setLiveMapuCaption("");
            if (
              callActiveRef.current &&
              voiceEngineRef.current === "handsfree-web" &&
              !micMutedRef.current
            ) {
              browserTransportRef.current?.startListening(
                langForSubtest(subtestRef.current),
                true
              );
            } else {
              setVoiceState("idle");
            }
          });
        } else {
          setVoiceState("idle");
        }

        await persistSessionMessages(
          fullMessages,
          json.inferredTopic || cleanTopic,
          stars,
          json.summaryFeedback ?? "",
          json.evaluation
        );
      } catch {
        pushToast(
          "Gagal terhubung ke Mapu. Periksa koneksi lalu coba lagi.",
          "error"
        );
        setMessages(prevMessages);
        if (!fromVoice) setInputText(cleanText);
        setVoiceState("idle");
      } finally {
        setSending(false);
      }
    },
    [isGuest, langForSubtest, persistSessionMessages, pushToast]
  );

  useEffect(() => {
    setVoiceSupport(getVoiceSupport());
    const bt = new BrowserMapuVoiceTransport();
    browserTransportRef.current = bt;
    return () => {
      bt.dispose();
      geminiLiveRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    browserTransportRef.current?.updateCallbacks({
      onInterimTranscript: (text) => setLiveUserCaption(text),
      onFinalTranscript: (committed) => {
        setLiveUserCaption("");
        if (voiceModeRef.current || callActiveRef.current) {
          void submitExplanation(committed, true);
        } else {
          setInputText((prev) => (prev ? `${prev} ${committed}` : committed));
        }
      },
      onListeningChange: (isListening) => {
        setVoiceState((prev) =>
          isListening ? "listening" : prev === "listening" ? "idle" : prev
        );
      },
      onSpeakingChange: (isSpeaking) => {
        if (!isSpeaking) setSpeakingIdx(null);
        setVoiceState((prev) =>
          isSpeaking ? "speaking" : prev === "speaking" ? "idle" : prev
        );
      },
      onAudioLevel: (lvl) => setAudioLevel(lvl),
      onError: (msg) => pushToast(msg, "error"),
    });
  }, [pushToast, submitExplanation]);

  const stopLiveVoiceCall = useCallback(() => {
    setCallActive(false);
    callActiveRef.current = false;
    setVoiceEngine(null);
    voiceEngineRef.current = null;
    setMicMuted(false);
    setAudioLevel(0);
    setLiveUserCaption("");
    setLiveMapuCaption("");
    setVoiceState("idle");
    geminiLiveRef.current?.dispose();
    geminiLiveRef.current = null;
    browserTransportRef.current?.dispose();
  }, []);

  const startHandsFreeWebFallback = useCallback(() => {
    setVoiceEngine("handsfree-web");
    voiceEngineRef.current = "handsfree-web";
    setCallActive(true);
    callActiveRef.current = true;
    const lang = langForSubtest(subtestRef.current);
    const intro = topicRef.current.trim()
      ? `Halo! Yuk langsung jelaskan konsep ${topicRef.current.trim()} pakai bahasamu sendiri, aku mendengarkan.`
      : `Halo! Aku Mapu. Sebutkan saja konsep UTBK yang mau kamu bahas, aku langsung mendengarkan.`;
    setLiveMapuCaption(intro);
    const spoke = browserTransportRef.current?.speak(intro, lang, () => {
      setLiveMapuCaption("");
      if (callActiveRef.current && !micMutedRef.current) {
        browserTransportRef.current?.startListening(lang, true);
      }
    });
    if (!spoke) {
      setLiveMapuCaption("");
      browserTransportRef.current?.startListening(lang, true);
    }
  }, [langForSubtest]);

  const startLiveVoiceCall = useCallback(async () => {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }

    stopLiveVoiceCall();
    setCallActive(true);
    callActiveRef.current = true;
    setVoiceState("connecting");

    // 1. Try native Gemini Live WebSocket bidirectional audio first (<0.5s instant voice!)
    if (voiceSupport.webAudio) {
      try {
        const res = await fetch("/api/feynman/live-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subtest: subtestRef.current,
            topic: topicRef.current.trim(),
          }),
        });
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          token?: string;
          models?: string[];
          systemInstruction?: string;
        } | null;

        if (res.ok && json?.ok && json.token && json.systemInstruction) {
          const models =
            Array.isArray(json.models) && json.models.length > 0
              ? json.models
              : ["models/gemini-live-1", "models/gemini-4-live"];

          for (const modelName of models) {
            const live = new GeminiLiveCallTransport({
              onStateChange: (st) => setVoiceState(st),
              onAudioLevel: (lvl) => setAudioLevel(lvl),
              onEngineReady: () => {
                setVoiceEngine("gemini-live");
                voiceEngineRef.current = "gemini-live";
              },
              onUserTranscript: (txt, isFinal) => {
                setLiveUserCaption(isFinal ? "" : txt);
              },
              onAssistantTranscript: (txt, isFinal) => {
                setLiveMapuCaption(isFinal ? "" : txt);
              },
              onTurnCompleted: (userTxt, mapuTxt) => {
                setLiveUserCaption("");
                setLiveMapuCaption("");
                if (!userTxt && !mapuTxt) return;
                const nowIso = new Date().toISOString();
                const appended: FeynmanMessage[] = [];
                if (userTxt) {
                  appended.push({
                    role: "user",
                    content: userTxt,
                    createdAt: nowIso,
                  });
                }
                if (mapuTxt) {
                  appended.push({
                    role: "assistant",
                    content: mapuTxt,
                    createdAt: nowIso,
                  });
                }
                if (appended.length > 0) {
                  const full = [...messagesRef.current, ...appended];
                  setMessages(full);
                  if (userTxt) {
                    void runBackgroundRubricForLiveTurn(userTxt, full);
                  }
                }
              },
              onError: (msg) => pushToast(msg, "info"),
            });

            geminiLiveRef.current = live;
            const connected = await live.connect({
              token: json.token,
              model: modelName,
              systemInstruction: json.systemInstruction,
              topic: topicRef.current.trim(),
              subtest: subtestRef.current,
            });
            if (connected) {
              return;
            }
          }
        }
      } catch {
        // Fall through cleanly to hands-free Web Speech loop
      }
    }

    // 2. Seamless automatic fallback: Continuous Hands-Free Web Speech Loop
    startHandsFreeWebFallback();
  }, [
    isGuest,
    pushToast,
    runBackgroundRubricForLiveTurn,
    startHandsFreeWebFallback,
    stopLiveVoiceCall,
    voiceSupport.webAudio,
  ]);

  function startNewSession() {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    stopLiveVoiceCall();
    setActiveSessionId(null);
    activeSessionIdRef.current = null;
    setTopic("");
    setMessages([]);
    setInputText("");
    setHistoryOpen(false);
  }

  function loadSession(s: FeynmanSessionRow) {
    stopLiveVoiceCall();
    setActiveSessionId(s.id);
    activeSessionIdRef.current = s.id;
    setSubtest(s.subtest);
    setTopic(s.topic);
    setMessages(Array.isArray(s.messages) ? s.messages : []);
    setHistoryOpen(false);
  }

  // Text-mode single dictation button
  function toggleDictationOnly() {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    if (voiceState === "listening") {
      browserTransportRef.current?.stopListening();
      return;
    }
    setLiveUserCaption("");
    browserTransportRef.current?.startListening(langForSubtest(subtest), false);
  }

  function toggleCallMute() {
    const next = !micMuted;
    setMicMuted(next);
    micMutedRef.current = next;
    if (voiceEngine === "gemini-live") {
      geminiLiveRef.current?.setMicMuted(next);
    } else if (voiceEngine === "handsfree-web") {
      if (next) {
        browserTransportRef.current?.stopListening();
      } else {
        browserTransportRef.current?.startListening(
          langForSubtest(subtest),
          true
        );
      }
    }
  }

  function interruptMapuNow() {
    if (voiceEngine === "gemini-live") {
      geminiLiveRef.current?.interruptSpeaking();
    } else {
      browserTransportRef.current?.stopSpeaking();
      if (callActive && !micMuted) {
        browserTransportRef.current?.startListening(
          langForSubtest(subtest),
          true
        );
      }
    }
  }

  function toggleSpeakMessage(text: string, idx: number) {
    if (!voiceSupport.tts) {
      pushToast("Browser tidak mendukung pemutaran suara.", "info");
      return;
    }
    if (speakingIdx === idx) {
      browserTransportRef.current?.stopSpeaking();
      setSpeakingIdx(null);
      return;
    }
    setSpeakingIdx(idx);
    browserTransportRef.current?.speak(text, langForSubtest(subtest));
  }

  function switchMode(nextVoice: boolean) {
    if (!nextVoice) {
      stopLiveVoiceCall();
    } else {
      browserTransportRef.current?.dispose();
    }
    setVoiceMode(nextVoice);
  }

  const voiceStatusLabel: Record<MapuVoiceState, string> = {
    idle: "Siap mulai panggilan suara langsung",
    connecting: "Menyambungkan suara langsung ke Mapu...",
    listening: micMuted
      ? "Mikrofon dibisukan sementara"
      : "Mendengarkan... Langsung bicara saja (tanpa perlu tekan tombol)",
    thinking: "Mapu memikirkan tanggapan...",
    speaking: "Mapu berbicara... (Kamu bisa langsung memotong pembicaraan)",
  };

  const ringScale = 1 + Math.min(0.22, audioLevel * 0.24);

  return (
    <div className="min-w-0 space-y-4 rpg-appear">
      <PixelCard
        title="LEARN WITH MAPU"
        subtitle="Jelaskan konsep UTBK dengan bahasamu sendiri. Ngobrol suara langsung dua arah ala asisten suara atau tulis lewat teks."
        badge={
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div
              role="group"
              aria-label="Mode interaksi Mapu"
              className="inline-flex flex-1 sm:flex-none border border-[#5C4033]/40 bg-[#FAF3E6] rpg-subcard p-0.5"
            >
              <button
                type="button"
                onClick={() => switchMode(false)}
                className={`flex-1 sm:flex-none inline-flex min-h-[38px] items-center justify-center gap-1.5 px-3 text-xs font-semibold cursor-pointer ${
                  !voiceMode
                    ? "bg-[#2D1B10] text-[#E9A825] font-bold"
                    : "text-[var(--ink-primary)]"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                <span>Teks</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode(true)}
                className={`flex-1 sm:flex-none inline-flex min-h-[38px] items-center justify-center gap-1.5 px-3 text-xs font-semibold cursor-pointer ${
                  voiceMode
                    ? "bg-[#3A7D44] text-[#FFFDF9] font-bold"
                    : "text-[var(--ink-primary)]"
                }`}
              >
                <Radio className="h-3.5 w-3.5 shrink-0" />
                <span>Suara Langsung</span>
              </button>
            </div>

            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={startNewSession}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Sesi Baru</span>
            </PixelButton>
          </div>
        }
      >
        {!dbReady && (
          <div className="border border-[#D97724]/70 bg-[#FAF3E6] px-3 py-2 text-xs text-[#2D1B10]">
            Tabel <code className="font-mono font-bold">feynman_sessions</code> belum terdeteksi.
            Jalankan <code className="font-mono font-bold">supabase/phase3_migration.sql</code> agar riwayat tersimpan.
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Main Learn with Mapu Workspace */}
          <div className="lg:col-span-8 space-y-4">
            {/* Compact Topic & Subtest Setup */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label
                  htmlFor="mapu-subtest"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]"
                >
                  Subtes UTBK 2027
                </label>
                <select
                  id="mapu-subtest"
                  value={subtest}
                  onChange={(e) => setSubtest(e.target.value)}
                  className="pixel-input min-h-[42px] w-full px-3 py-2 text-sm sm:text-xs font-semibold cursor-pointer"
                >
                  {FEYNMAN_SUBTESTS.map((st) => (
                    <option key={st.code} value={st.code}>
                      {st.code} — {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-8">
                <label
                  htmlFor="mapu-topic"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]"
                >
                  Topik Konsep (Opsional di Mode Suara — Bisa Sebut Langsung)
                </label>
                <input
                  id="mapu-topic"
                  type="text"
                  list="mapu-topic-suggestions"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Modus Tollens, Kalimat Efektif EYD V, Peluang..."
                  className="pixel-input min-h-[42px] w-full px-3 py-2 text-sm sm:text-xs font-semibold"
                />
                <datalist id="mapu-topic-suggestions">
                  {topicSuggestions.map((item) => (
                    <option key={item.id} value={item.title} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* ChatGPT-Style Hands-Free Live Voice Assistant Studio */}
            {voiceMode && (
              <div className="border-2 border-[#3B2314] bg-[#2D1B10] p-4 sm:p-5 text-[#FFFDF9] shadow-[0_4px_0_0_#1A0F09] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8c583a]/40 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block h-2.5 w-2.5 shrink-0 border border-[#FFFDF9]/50 ${
                        callActive
                          ? voiceState === "speaking"
                            ? "bg-[#E9A825] animate-pulse"
                            : voiceState === "listening"
                              ? "bg-[#4ade80] animate-pulse"
                              : "bg-[#D97724] animate-pulse"
                          : "bg-[#8c583a]"
                      }`}
                    />
                    <span className="font-pixel text-[9px] text-[#E9A825]">
                      {callActive
                        ? voiceEngine === "gemini-live"
                          ? "MAPU LIVE VOICE • REALTIME AUDIO"
                          : "MAPU HANDS-FREE VOICE"
                        : "ASISTEN SUARA MAPU"}
                    </span>
                  </div>

                  {latestEval && (
                    <PixelBadge tone={MASTERY_TONE[latestEval.masteryLevel]}>
                      {latestEval.overallScore}/100 • {latestEval.masteryLevel.toUpperCase()}
                    </PixelBadge>
                  )}
                </div>

                {/* Center Audio-Reactive Mapu Orb + Live Captions */}
                <div className="flex flex-col items-center justify-center py-2 text-center space-y-3">
                  <div className="relative flex h-28 w-28 items-center justify-center">
                    <div
                      aria-hidden="true"
                      style={{
                        transform: `scale(${callActive ? ringScale : 1})`,
                        transition: "transform 90ms ease-out",
                      }}
                      className={`absolute inset-0 border-2 ${
                        !callActive
                          ? "border-[#8c583a]/50 bg-[#3B2314]"
                          : voiceState === "speaking"
                            ? "border-[#E9A825] bg-[#D97724]/25"
                            : voiceState === "listening" && !micMuted
                              ? "border-[#4ade80] bg-[#3A7D44]/30"
                              : "border-[#D97724] bg-[#3B2314]"
                      }`}
                    />
                    <div className="relative z-10 border-2 border-[#3B2314] bg-[#FAF3E6] p-2">
                      <PixelCapybaraSprite
                        className="h-16 w-16"
                        mood={voiceState === "speaking" ? "excited" : "focused"}
                        accessory="fedora"
                        outfit="jubah_prof"
                        face="glasses"
                      />
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm font-bold text-[#FAF3E6]">
                    {voiceStatusLabel[voiceState]}
                  </p>

                  {/* Live Streaming Transcript Box */}
                  <div className="w-full border border-[#8c583a]/60 bg-[#1e120a] px-3.5 py-2.5 text-left text-xs leading-relaxed min-h-[54px]">
                    {liveMapuCaption ? (
                      <p className="text-[#ffd166]">
                        <strong className="font-pixel text-[8px] mr-1.5 text-[#E9A825]">
                          MAPU:
                        </strong>
                        {liveMapuCaption}
                      </p>
                    ) : liveUserCaption ? (
                      <p className="text-[#FAF3E6]">
                        <strong className="font-pixel text-[8px] mr-1.5 text-[#4ade80]">
                          KAMU:
                        </strong>
                        {liveUserCaption}
                      </p>
                    ) : (
                      <p className="text-[#e8d6bc]/80">
                        {callActive
                          ? "Bicara santai saja seperti telepon — Mapu otomatis mendeteksi saat kamu selesai bicara dan langsung menjawab tanpa perlu klik tombol."
                          : "Tekan Mulai Panggilan Suara untuk ngobrol dua arah secara langsung tanpa jeda tombol. Rubrik skor tetap dinilai otomatis di latar belakang!"}
                      </p>
                    )}
                  </div>
                </div>

                {/* Call Controls */}
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  {!callActive ? (
                    <PixelButton
                      type="button"
                      variant="moss"
                      size="lg"
                      disabled={!voiceSupport.stt}
                      onClick={() => void startLiveVoiceCall()}
                    >
                      <PhoneCall className="h-4 w-4 shrink-0" />
                      <span>Mulai Panggilan Suara</span>
                    </PixelButton>
                  ) : (
                    <>
                      <PixelButton
                        type="button"
                        variant={micMuted ? "primary" : "secondary"}
                        size="md"
                        onClick={toggleCallMute}
                      >
                        {micMuted ? (
                          <>
                            <MicOff className="h-4 w-4 shrink-0" />
                            <span>Nyalakan Mic</span>
                          </>
                        ) : (
                          <>
                            <Mic className="h-4 w-4 shrink-0" />
                            <span>Bisukan Mic</span>
                          </>
                        )}
                      </PixelButton>

                      {voiceState === "speaking" && (
                        <PixelButton
                          type="button"
                          variant="secondary"
                          size="md"
                          onClick={interruptMapuNow}
                        >
                          <Square className="h-3.5 w-3.5 shrink-0" />
                          <span>Potong Bicara</span>
                        </PixelButton>
                      )}

                      <PixelButton
                        type="button"
                        variant="danger"
                        size="md"
                        onClick={stopLiveVoiceCall}
                      >
                        <PhoneOff className="h-4 w-4 shrink-0" />
                        <span>Akhiri Panggilan</span>
                      </PixelButton>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Mapu Conversation Area */}
            <div className="rpg-subcard border border-[#5C4033]/30 bg-[#FAF3E6] p-3 sm:p-4 min-h-[260px] max-h-[460px] overflow-y-auto space-y-3">
              {messages.length === 0 ? (
                <div className="flex flex-col sm:flex-row items-center gap-4 py-6 px-2">
                  <div className="shrink-0 border border-[#5C4033]/35 bg-[#FFFDF9] p-2">
                    <PixelCapybaraSprite
                      className="h-20 w-20"
                      mood="focused"
                      accessory="glasses"
                      outfit="jubah_prof"
                    />
                  </div>
                  <div className="space-y-1.5 text-center sm:text-left">
                    <p className="font-pixel text-[11px] text-[var(--ink-primary)]">
                      Halo! Aku Mapu.
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                      Coba jelaskan satu konsep UTBK seolah kamu sedang mengajari teman,
                      atau tekan tab <strong>Suara Langsung</strong> untuk ngobrol dua arah
                      secara instan seperti asisten suara!
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((m, idx) => {
                  const isLatestAssistant =
                    m.role === "assistant" && idx === messages.length - 1;
                  return (
                    <div
                      key={`${m.createdAt}-${idx}`}
                      className={`border p-3 sm:p-3.5 text-xs sm:text-sm leading-relaxed ${
                        m.role === "user"
                          ? "ml-3 sm:ml-10 border-[#5C4033]/35 bg-[#FFFDF9] rpg-surface text-[var(--ink-primary)]"
                          : "mr-3 sm:mr-10 border-[#3A7D44]/50 bg-[#e7f6e9] text-[#173a1d]"
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="font-pixel text-[9px]">
                          {m.role === "user" ? "KAMU" : "MAPU"}
                        </span>
                        {m.role === "assistant" && (
                          <button
                            type="button"
                            onClick={() => toggleSpeakMessage(m.content, idx)}
                            aria-label="Bacakan jawaban Mapu"
                            className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center border border-[#3A7D44]/50 bg-[#FFFDF9] text-[#173a1d] cursor-pointer hover:bg-[#c7e6cb]"
                          >
                            {speakingIdx === idx ? (
                              <VolumeX className="h-3.5 w-3.5" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap">{m.content}</p>
                      {m.role === "assistant" && m.evaluation && (
                        <RubricCard
                          evaluation={m.evaluation}
                          defaultOpen={isLatestAssistant}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Text Explanation Form */}
            {!voiceMode && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitExplanation(inputText, false);
                }}
                className="space-y-2.5"
              >
                <textarea
                  rows={3}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Jelaskan konsepnya dengan bahasamu sendiri, sertakan prinsip kerja & 1 contoh konkret..."
                  className="pixel-input w-full px-3 py-2.5 text-sm sm:text-xs leading-relaxed"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <PixelButton
                    type="button"
                    variant={voiceState === "listening" ? "danger" : "secondary"}
                    size="sm"
                    onClick={toggleDictationOnly}
                    disabled={!voiceSupport.stt || sending}
                  >
                    {voiceState === "listening" ? (
                      <MicOff className="h-4 w-4 shrink-0" />
                    ) : (
                      <Mic className="h-4 w-4 shrink-0" />
                    )}
                    <span>
                      {voiceState === "listening" ? "Stop Dikte" : "Dikte Suara"}
                    </span>
                  </PixelButton>

                  <PixelButton
                    type="submit"
                    variant="moss"
                    size="sm"
                    loading={sending}
                  >
                    <Send className="h-4 w-4 shrink-0" />
                    <span>Kirim ke Mapu</span>
                  </PixelButton>
                </div>
              </form>
            )}
          </div>

          {/* Saved Sessions: collapsible on mobile so workspace stays calm, open on desktop */}
          <div className="lg:col-span-4 space-y-2.5">
            <button
              type="button"
              onClick={() => setHistoryOpen((p) => !p)}
              aria-expanded={historyOpen}
              className="lg:hidden flex min-h-[42px] w-full items-center justify-between gap-2 border border-[#5C4033]/35 bg-[#FAF3E6] rpg-subcard px-3 py-2 text-xs font-bold cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <History className="h-4 w-4 shrink-0 text-[#D97724]" />
                <span>Riwayat Belajar Mapu ({sessions.length})</span>
              </span>
              {historyOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            <div
              className={`${
                historyOpen ? "block" : "hidden"
              } lg:block border border-[#5C4033]/25 bg-[#FAF3E6]/70 rpg-subcard p-3 space-y-2.5`}
            >
              <div className="hidden lg:flex items-center justify-between gap-2 border-b border-[#5C4033]/15 pb-2">
                <span className="font-pixel text-[10px] text-[var(--ink-primary)]">
                  RIWAYAT MAPU
                </span>
                <PixelBadge tone="wood">{sessions.length}</PixelBadge>
              </div>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-0.5">
                {sessions.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)] py-4 text-center">
                    Belum ada sesi tersimpan. Mulai jelaskan satu topik ke Mapu!
                  </p>
                ) : (
                  sessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => loadSession(s)}
                      className={`w-full text-left border p-2.5 transition-colors cursor-pointer ${
                        activeSessionId === s.id
                          ? "border-[#D97724] bg-[#fde8d7] text-[#2D1B10]"
                          : "border-[#5C4033]/25 bg-[#FFFDF9] rpg-surface hover:border-[#3B2314]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <PixelBadge tone="sky">{s.subtest}</PixelBadge>
                        {typeof s.stars === "number" && (
                          <span className="text-[11px] font-bold tabular-nums text-[#8c4b14]">
                            {s.stars}/5
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs font-bold truncate">{s.topic}</p>
                      {s.summary_feedback && (
                        <p className="mt-0.5 text-[11px] opacity-80 line-clamp-2">
                          {s.summary_feedback}
                        </p>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </PixelCard>
    </div>
  );
}
