"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  History,
  Mic,
  MicOff,
  Plus,
  Send,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { awardUserRewards } from "@/lib/progression";
import {
  FEYNMAN_SUBTESTS,
  type FeynmanMessage,
  type FeynmanSessionRow,
} from "@/lib/phase3-data";
import type { BurrowData } from "@/lib/types";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";
import { PixelBadge, PixelButton, PixelCard, useToast } from "./ui/PixelUI";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function StarRating({ stars }: { stars: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${stars} dari 5 Bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`h-3.5 w-3.5 ${
            n <= stars
              ? "fill-[#E9A825] text-[#3B2314]"
              : "fill-transparent text-[#8c583a]/50"
          }`}
        />
      ))}
      <span className="ml-1 font-pixel text-[9px]">{stars}/5</span>
    </span>
  );
}

export function FeynmanTutorClient({
  data,
  initialSessions,
  schemaReady,
}: {
  data: BurrowData;
  initialSessions: FeynmanSessionRow[];
  schemaReady: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const userId = data.profile.id;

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
  const [latestStars, setLatestStars] = useState<number | null>(
    initialSessions[0]?.stars ?? null
  );
  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [dbReady, setDbReady] = useState(schemaReady);

  // Web Speech API (optional mic & speaker)
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const win = window as unknown as Record<string, unknown>;
    if (win.SpeechRecognition || win.webkitSpeechRecognition) {
      setSpeechSupported(true);
    }
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function startNewSession() {
    setActiveSessionId(null);
    setTopic("");
    setMessages([]);
    setLatestStars(null);
    setInputText("");
  }

  function loadSession(s: FeynmanSessionRow) {
    setActiveSessionId(s.id);
    setSubtest(s.subtest);
    setTopic(s.topic);
    setMessages(Array.isArray(s.messages) ? s.messages : []);
    setLatestStars(s.stars);
  }

  function toggleMic() {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      pushToast("Browser ini belum mendukung dikte suara Web Speech API.", "info");
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const rec = new Ctor();
    rec.lang = subtest === "LBE" ? "en-US" : "id-ID";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
      pushToast("Gagal menangkap suara. Pastikan izin mikrofon aktif.", "error");
    };
    rec.onend = () => {
      setListening(false);
    };
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      pushToast("Mikrofon belum bisa dipakai. Coba lagi.", "error");
    }
  }

  function toggleSpeak(text: string, idx: number) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      pushToast("Browser tidak mendukung pemutaran suara.", "info");
      return;
    }
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = subtest === "LBE" ? "en-US" : "id-ID";
    utter.onend = () => setSpeakingIdx(null);
    utter.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utter);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const cleanTopic = topic.trim();
    const cleanText = inputText.trim();
    if (!cleanTopic) {
      pushToast("Tulis dulu nama konsep/topik yang mau kamu jelaskan.", "info");
      return;
    }
    if (!cleanText) {
      pushToast("Ketik atau ucapkan penjelasanmu untuk Prof. Capy.", "info");
      return;
    }

    setSending(true);
    const userMsg: FeynmanMessage = {
      role: "user",
      content: cleanText,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputText("");

    try {
      const res = await fetch("/api/feynman", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subtest,
          topic: cleanTopic,
          explanation: cleanText,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      // Platform errors (timeout/504) return HTML, not JSON.
      const json = ((await res.json().catch(() => null)) ?? { ok: false }) as {
        ok: boolean;
        reply?: string;
        stars?: number;
        summaryFeedback?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.reply) {
        pushToast(json.error ?? "Prof. Capy sedang sibuk. Coba lagi.", "error");
        setMessages(messages);
        setInputText(cleanText);
        return;
      }

      const stars = json.stars ?? 3;
      const assistantMsg: FeynmanMessage = {
        role: "assistant",
        content: json.reply,
        stars,
        createdAt: new Date().toISOString(),
      };
      const fullMessages = [...nextHistory, assistantMsg];
      setMessages(fullMessages);
      setLatestStars(stars);

      const isBrandNewSession = !activeSessionId;
      let sessionSaved = false;
      const supabase = createSupabaseBrowserClient();

      if (dbReady) {
        if (activeSessionId && !activeSessionId.startsWith("local-")) {
          const { data: updated, error } = await supabase
            .from("feynman_sessions")
            .update({
              subtest,
              topic: cleanTopic,
              messages: fullMessages,
              stars,
              summary_feedback: json.summaryFeedback ?? "",
            })
            .eq("id", activeSessionId)
            .eq("user_id", userId)
            .select("id, user_id, subtest, topic, messages, stars, summary_feedback, created_at, updated_at")
            .single<FeynmanSessionRow>();
          if (!error && updated) {
            setSessions((prev) =>
              prev.map((s) => (s.id === updated.id ? updated : s))
            );
          } else if (error) {
            pushToast("Riwayat sesi gagal disimpan. Coba kirim lagi.", "error");
          }
        } else {
          const { data: inserted, error } = await supabase
            .from("feynman_sessions")
            .insert({
              user_id: userId,
              subtest,
              topic: cleanTopic,
              messages: fullMessages,
              stars,
              summary_feedback: json.summaryFeedback ?? "",
            })
            .select("id, user_id, subtest, topic, messages, stars, summary_feedback, created_at, updated_at")
            .single<FeynmanSessionRow>();
          if (!error && inserted) {
            setActiveSessionId(inserted.id);
            setSessions((prev) => [inserted, ...prev]);
            sessionSaved = true;
          } else if (error) {
            setDbReady(false);
          }
        }
      }

      if (isBrandNewSession && sessionSaved) {
        const reward = await awardUserRewards(supabase, userId, 20, 10);
        if (reward.data) {
          pushToast(
            `Evaluasi Prof. Capy: ${stars}/5 Bintang! +20 XP & +10 Koin`,
            "success"
          );
          router.refresh();
        }
      }
    } catch {
      pushToast("Gagal terhubung ke /api/feynman.", "error");
      setMessages(messages);
      setInputText(cleanText);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-w-0 space-y-5 rpg-appear">
      {/* Header */}
      <PixelCard
        title="TUTOR AI FEYNMAN — PROF. CAPY"
        subtitle="Ajarkan konsep UTBK 2027 dengan bahasamu sendiri. Prof. Capy menilai 1–5 Bintang dan menguji celah pemahamanmu secara Socratic."
        badge={
          <div className="flex items-center gap-2">
            {latestStars !== null && (
              <PixelBadge tone="amber">
                <StarRating stars={latestStars} />
              </PixelBadge>
            )}
            <PixelButton type="button" variant="secondary" size="sm" onClick={startNewSession}>
              <Plus className="h-3.5 w-3.5" />
              Sesi Baru
            </PixelButton>
          </div>
        }
      >
        {!dbReady && (
          <div className="border-2 border-[#D97724] bg-[#FAF3E6] px-3 py-2 text-xs text-[#2D1B10]">
            Tabel <code className="font-mono font-bold">feynman_sessions</code> belum terdeteksi.
            Jalankan <code className="font-mono font-bold">supabase/phase3_migration.sql</code> agar riwayat tersimpan.
          </div>
        )}
      </PixelCard>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Main Tutor Workspace */}
        <div className="lg:col-span-8 space-y-4">
          <PixelCard>
            <div className="space-y-4">
              {/* Subtest Pills (7 UTBK 2027 Subtests: TPS & Literasi) */}
              <div>
                <p className="mb-1.5 text-xs font-bold text-[#5c3a21]">
                  Pilih Subtes UTBK 2027 (TPS &amp; Literasi)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FEYNMAN_SUBTESTS.map((st) => (
                    <button
                      key={st.code}
                      type="button"
                      onClick={() => setSubtest(st.code)}
                      className={`border-2 px-2.5 py-1 text-xs font-bold cursor-pointer ${
                        subtest === st.code
                          ? "border-[#3B2314] bg-[#3A7D44] text-[#FFFDF9]"
                          : "rpg-subcard border-[#3B2314]/40 bg-[#FAF3E6] text-[#2D1B10]"
                      }`}
                      title={`${st.name} (${st.cluster})`}
                    >
                      {st.code}
                      <span className="ml-1 text-[10px] opacity-75">({st.cluster})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Topic Input */}
              <div>
                <label
                  htmlFor="feynman-topic"
                  className="mb-1 block text-xs font-bold text-[#5c3a21]"
                >
                  Konsep / Topik yang Ingin Kamu Jelaskan
                </label>
                <input
                  id="feynman-topic"
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Modus Tollens, Kalimat Efektif EYD V, Peluang Kejadian Majemuk..."
                  className="pixel-input w-full px-3 py-2 text-xs sm:text-sm font-semibold"
                />
              </div>

              {/* Prof. Capy Chat Area */}
              <div className="rpg-subcard border-2 border-[#3B2314] bg-[#FAF3E6] p-3 sm:p-4 min-h-[260px] max-h-[420px] overflow-y-auto space-y-3">
                {messages.length === 0 ? (
                  <div className="flex flex-col sm:flex-row items-center gap-4 py-6 px-2">
                    <div className="shrink-0 border-2 border-[#3B2314] bg-[#FFFDF9] p-2">
                      <PixelCapybaraSprite
                        className="h-20 w-20"
                        mood="focused"
                        accessory="glasses"
                        outfit="jubah_prof"
                      />
                    </div>
                    <div className="space-y-1.5 text-center sm:text-left">
                      <p className="font-pixel text-xs text-[#2D1B10]">
                        Halo! Saya Prof. Capy.
                      </p>
                      <p className="text-xs sm:text-sm text-[#5c3a21] leading-relaxed">
                        Coba jelaskan satu konsep UTBK seolah-olah kamu sedang mengajari temanmu
                        yang baru belajar. Aku akan memberi skor 1–5 Bintang dan pertanyaan balik
                        agar pemahamanmu makin tajam!
                      </p>
                    </div>
                  </div>
                ) : (
                  messages.map((m, idx) => (
                    <div
                      key={`${m.createdAt}-${idx}`}
                      className={`border-2 p-3 text-xs sm:text-sm leading-relaxed ${
                        m.role === "user"
                          ? "ml-4 sm:ml-10 border-[#3B2314] bg-[#FFFDF9] text-[#2D1B10]"
                          : "mr-4 sm:mr-10 border-[#3A7D44] bg-[#e7f6e9] text-[#173a1d]"
                      }`}
                    >
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-pixel text-[10px]">
                          {m.role === "user" ? "KAMU" : "PROF. CAPY"}
                        </span>
                        <div className="flex items-center gap-2">
                          {m.role === "assistant" && typeof m.stars === "number" && (
                            <StarRating stars={m.stars} />
                          )}
                          {m.role === "assistant" && (
                            <button
                              type="button"
                              onClick={() => toggleSpeak(m.content, idx)}
                              aria-label="Bacakan jawaban Prof. Capy"
                              className="border border-[#3A7D44] bg-[#FFFDF9] p-1 text-[#173a1d] cursor-pointer hover:bg-[#c7e6cb]"
                            >
                              {speakingIdx === idx ? (
                                <VolumeX className="h-3.5 w-3.5" />
                              ) : (
                                <Volume2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Explanation Form + Optional Web Speech Mic */}
              <form onSubmit={handleSend} className="space-y-2">
                <textarea
                  rows={3}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Tulis penjelasanmu dengan bahasa sederhana di sini..."
                  className="pixel-input w-full px-3 py-2 text-xs sm:text-sm"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PixelButton
                      type="button"
                      variant={listening ? "danger" : "secondary"}
                      size="sm"
                      onClick={toggleMic}
                      disabled={!speechSupported}
                      title={
                        speechSupported
                          ? "Dikte penjelasan lewat mikrofon"
                          : "Browser belum mendukung Web Speech API"
                      }
                    >
                      {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      {listening ? "Stop Rekam" : "Suara (Mic)"}
                    </PixelButton>
                    <span className="text-[11px] text-[#6e4e37] hidden sm:inline">
                      Sesi baru: +20 XP & +10 Koin
                    </span>
                  </div>

                  <PixelButton
                    type="submit"
                    variant="moss"
                    size="sm"
                    loading={sending}
                  >
                    <Send className="h-4 w-4" />
                    Kirim ke Prof. Capy
                  </PixelButton>
                </div>
              </form>
            </div>
          </PixelCard>
        </div>

        {/* Saved Sessions Sidebar */}
        <div className="lg:col-span-4">
          <PixelCard
            title="RIWAYAT SESI FEYNMAN"
            subtitle="Tersimpan otomatis di akunmu."
            badge={
              <PixelBadge tone="wood">
                <History className="h-3 w-3" />
                {sessions.length}
              </PixelBadge>
            }
          >
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {sessions.length === 0 ? (
                <p className="text-xs text-[#6e4e37] py-4 text-center">
                  Belum ada sesi tersimpan. Mulai jelaskan satu topik ke Prof. Capy!
                </p>
              ) : (
                sessions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => loadSession(s)}
                    className={`w-full text-left border-2 p-2.5 transition-colors cursor-pointer ${
                      activeSessionId === s.id
                        ? "border-[#D97724] bg-[#fde8d7] text-[#2D1B10]"
                        : "rpg-subcard border-[#3B2314]/35 bg-[#FAF3E6]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PixelBadge tone="sky">{s.subtest}</PixelBadge>
                      {typeof s.stars === "number" && <StarRating stars={s.stars} />}
                    </div>
                    <p className="mt-1.5 text-xs font-bold truncate">{s.topic}</p>
                    {s.summary_feedback && (
                      <p className="mt-1 text-[11px] opacity-80 line-clamp-2">
                        {s.summary_feedback}
                      </p>
                    )}
                  </button>
                ))
              )}
            </div>
          </PixelCard>
        </div>
      </div>
    </div>
  );
}
