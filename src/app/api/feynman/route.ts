import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { callGemini, getGeminiKey } from "@/lib/gemini";
import { UTBK_2026_SUBMATERI } from "@/data/utbk2026Data";
import {
  buildFallbackMapuGrading,
  getFallbackQuestion,
  normalizeMapuEvaluation,
  scoreToStars,
} from "@/lib/mapu-grading";

export const maxDuration = 60;

const SUBTEST_LABELS: Record<string, string> = {
  PU: "Penalaran Umum (TPS)",
  PPU: "Pengetahuan & Pemahaman Umum (TPS)",
  PBM: "Pemahaman Bacaan & Menulis (TPS)",
  PK: "Pengetahuan Kuantitatif (TPS)",
  LBI: "Literasi Ilmu Pengetahuan (Literasi — eks Literasi Bahasa Indonesia, 30 soal)",
  LBE: "Literasi Bahasa Inggris (LBM)",
  PM: "Penalaran Matematika (LBM)",
};

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

function buildFallbackMicroSteps(topic: string, topicGroup?: string): string[] {
  const ctx = topicGroup ? `${topic} (${topicGroup})` : topic;
  return [
    `5 Menit 1 — Peta Konsep: Baca ringkasan definisi inti & 2 contoh paling dasar dari ${ctx}.`,
    `5 Menit 2 — Latihan Ringan: Kerjakan 2 soal tingkat mudah tanpa timer sambil catat pola atau jebakan utamanya.`,
    `5 Menit 3 — Cek Paham: Tutup catatan lalu jelaskan 1 kalimat inti ${topic} ke dirimu sendiri atau Mapu.`,
  ];
}

function findCurriculumContext(topic: string, subtestCode: string): string {
  const q = topic.trim().toLowerCase();
  if (!q) return "";
  const match =
    UTBK_2026_SUBMATERI.find(
      (item) =>
        item.title.toLowerCase() === q ||
        (item.subtests.includes(subtestCode as never) &&
          (item.title.toLowerCase().includes(q) || q.includes(item.title.toLowerCase())))
    ) ??
    UTBK_2026_SUBMATERI.find(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.topicGroup.toLowerCase().includes(q)
    );

  if (!match) return "";
  return `Konteks kurikulum resmi UTBK 2027: ${match.sectionTitle} -> Kelompok "${match.topicGroup}" -> Submateri "${match.title}" (Prioritas ${match.priority}, Subtes ${match.subtests.join("/")}).`;
}

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) return fail("Supabase belum dikonfigurasi di server.", 500);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return fail("Silakan login terlebih dahulu.", 401);

  let body: {
    mode?: "feynman" | "micro-steps";
    subtest?: string;
    topic?: string;
    topicGroup?: string;
    explanation?: string;
    voiceMode?: boolean;
    history?: unknown;
  } | null;
  try {
    body = await request.json();
  } catch {
    return fail("Body JSON tidak valid.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return fail("Body JSON tidak valid.", 400);
  }

  const mode = body.mode === "micro-steps" ? "micro-steps" : "feynman";
  const subtestCode = String(body.subtest ?? "PU").trim().toUpperCase();
  const subtestLabel = SUBTEST_LABELS[subtestCode] ?? SUBTEST_LABELS.PU;
  const rawTopic = String(body.topic ?? "").trim().slice(0, 140);
  const topicGroup = String(body.topicGroup ?? "").trim().slice(0, 120);
  const explanation = String(body.explanation ?? "").trim().slice(0, 4000);
  const voiceMode = Boolean(body.voiceMode);
  const topic =
    rawTopic ||
    (voiceMode && explanation
      ? explanation.split(/[.?!,\n]/)[0]?.trim().slice(0, 72) || `Konsep ${subtestCode}`
      : "");

  const history: IncomingMessage[] = (Array.isArray(body.history) ? body.history : [])
    .slice(-6)
    .filter(
      (m): m is IncomingMessage =>
        !!m &&
        typeof m === "object" &&
        ((m as IncomingMessage).role === "user" || (m as IncomingMessage).role === "assistant") &&
        typeof (m as IncomingMessage).content === "string"
    )
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

  const apiKey = getGeminiKey();

  if (mode === "micro-steps") {
    if (!topic) return fail("Nama submateri tidak boleh kosong.", 400);

    const fallback = () =>
      NextResponse.json({
        ok: true,
        source: "fallback",
        steps: buildFallbackMicroSteps(topic, topicGroup),
      });
    if (!apiKey) return fallback();

    const microPrompt = [
      "Kamu adalah Mapu, teman belajar UTBK-SNBT 2027 yang hangat, jelas, dan praktis.",
      `Siswa merasa bingung atau berat untuk mulai belajar submateri "${topic}"${topicGroup ? ` (kelompok: ${topicGroup})` : ""} pada subtes ${subtestCode}.`,
      "Pecah topik ini menjadi TEPAT 3 langkah kecil berdurasi 5 menit masing-masing agar mudah dimulai.",
      "Gunakan Bahasa Indonesia yang santai, jelas, dan konkret. Jangan pakai emoji Unicode.",
      'Kembalikan STRICT JSON: { "steps": ["5 Menit 1: ...", "5 Menit 2: ...", "5 Menit 3: ..."] }',
    ].join("\n");

    const r = await callGemini(apiKey, {
      contents: [{ role: "user", parts: [{ text: microPrompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 500,
        responseMimeType: "application/json",
      },
    });
    if (!r.ok) return fallback();
    try {
      const parsed = JSON.parse(r.text || "{}") as { steps?: unknown };
      const steps = Array.isArray(parsed.steps)
        ? parsed.steps.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
        : [];
      if (steps.length > 0) {
        return NextResponse.json({ ok: true, source: "gemini", model: r.model, steps });
      }
    } catch {
      // fall through to fallback
    }
    return fallback();
  }

  if (!topic || !explanation) return fail("Isi topik dan penjelasanmu untuk Mapu.", 400);

  const mapuFallback = () => {
    const fb = buildFallbackMapuGrading(subtestCode, topic, explanation);
    return NextResponse.json({
      ok: true,
      source: "fallback",
      reply: fb.reply,
      stars: fb.stars,
      summaryFeedback: fb.summaryFeedback,
      evaluation: fb.evaluation,
    });
  };
  if (!apiKey) return mapuFallback();

  const curriculumContext = findCurriculumContext(topic, subtestCode);
  const transcript = history
    .map((m) => `${m.role === "user" ? "Siswa" : "Mapu"}: ${m.content}`)
    .join("\n");

  const systemPrompt = [
    "Kamu adalah Mapu (Learn with Mapu), teman belajar AI yang hangat, jujur, ketat secara konsep, dan bergaya Socratic untuk persiapan UTBK-SNBT 2027 (7 subtes, 160 soal, 195 menit).",
    `Subtes aktif: ${subtestCode} — ${subtestLabel}.`,
    `Topik yang WAJIB menjadi patokan evaluasi: "${topic}".`,
    curriculumContext || "Pastikan seluruh evaluasi berpatokan pada kebenaran konsep akademik untuk topik tersebut.",
    "",
    "ATURAN PENILAIAN KETAT (WAJIB DIPATUHI):",
    "- Nilai berdasarkan KEBENARAN KONSEP & KELENGKAPAN, bukan karena bahasa siswa terdengar lancar atau percaya diri.",
    "- DILARANG memberi pujian kosong. Jika penjelasan hanya mengulang judul topik, sangat dangkal, melenceng dari topik, atau salah konsep, wajib beri accuracy <= 10 dan overallScore < 45.",
    "- Bagi skor menjadi 4 dimensi masing-masing 0–25 (total overallScore = jumlah 4 dimensi, 0–100):",
    "  1. accuracy (0-25): Ketepatan fakta, definisi, rumus, atau logika konsep terhadap topik.",
    "  2. completeness (0-25): Apakah poin/syarat kunci dari topik sudah tercakup.",
    "  3. clarity (0-25): Kejelasan alur berpikir dan kesederhanaan bahasa.",
    "  4. example (0-25): Kehadiran contoh konkret, penerapan, atau analogi yang tepat.",
    "- Mapping masteryLevel: 0-39 = 'Belum Paham', 40-64 = 'Mulai Paham', 65-84 = 'Cukup Kuat', 85-100 = 'Mantap'.",
    "- missingConcepts: array 0-3 poin singkat konsep penting yang belum disebut siswa.",
    "- misconceptions: array 0-3 kesalahan fakta/logika spesifik yang ditemukan (kosongkan [] jika tidak ada error faktual).",
    "- nextFollowUpQuestion: TEPAT 1 pertanyaan Socratic terarah untuk menutup celah atau menguji pemahaman lebih dalam.",
    voiceMode
      ? "- Karena siswa memakai ASISTEN SUARA REALTIME (seperti telepon langsung), buat field `reply` SANGAT RINGKAS (maksimal 2 kalimat pendek natural, langsung ke inti koreksi + 1 pertanyaan balik, tanpa markdown/bullet) agar bisa diucapkan instan."
      : "- Field `reply` harus ringkas, hangat, jujur menunjukkan kekuatan + koreksi utama, lalu akhiri dengan nextFollowUpQuestion.",
    "- Gunakan Bahasa Indonesia yang jernih (untuk LBE boleh selipkan istilah/kalimat Inggris secukupnya). Jangan gunakan emoji Unicode.",
    "",
    'Kembalikan STRICT JSON dengan struktur tepat:',
    '{',
    '  "reply": "tanggapan natural Mapu",',
    '  "summaryFeedback": "ringkasan 1 kalimat objektif untuk riwayat",',
    '  "overallScore": 0,',
    '  "masteryLevel": "Belum Paham" | "Mulai Paham" | "Cukup Kuat" | "Mantap",',
    '  "rubricBreakdown": { "accuracy": 0, "completeness": 0, "clarity": 0, "example": 0 },',
    '  "missingConcepts": ["..."],',
    '  "misconceptions": ["..."],',
    '  "nextFollowUpQuestion": "..."',
    '}',
  ].join("\n");

  const userPrompt = transcript
    ? `RIWAYAT DISKUSI:\n${transcript}\n\nPENJELASAN TERBARU SISWA:\n${explanation}`
    : `PENJELASAN SISWA:\n${explanation}`;

  const r = await callGemini(apiKey, {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: voiceMode ? 480 : 900,
      responseMimeType: "application/json",
    },
  });
  if (!r.ok) return mapuFallback();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(r.text || "{}") as Record<string, unknown>;
  } catch {
    return mapuFallback();
  }

  const reply = String(parsed.reply ?? "").trim();
  if (!reply) return mapuFallback();

  const evaluation =
    normalizeMapuEvaluation(parsed, getFallbackQuestion(subtestCode)) ??
    buildFallbackMapuGrading(subtestCode, topic, explanation).evaluation;

  const stars = scoreToStars(evaluation.overallScore);
  const summaryFeedback =
    String(parsed.summaryFeedback ?? "").trim() ||
    `${topic} (${subtestCode}): ${evaluation.overallScore}/100 (${evaluation.masteryLevel})`;

  return NextResponse.json({
    ok: true,
    model: r.model,
    inferredTopic: topic,
    reply,
    stars,
    summaryFeedback,
    evaluation,
  });
}
