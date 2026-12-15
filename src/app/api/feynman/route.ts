import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { callGemini, geminiErrorMessage, getGeminiKey } from "@/lib/gemini";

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
    `5 Menit 3 — Cek Paham: Tutup catatan lalu jelaskan 1 kalimat inti ${topic} ke dirimu sendiri atau Prof. Capy.`,
  ];
}

const SOCRATIC_PROMPTS: Record<string, string> = {
  PU: "Coba beri 1 contoh premis atau pola angka singkat agar terlihat apakah penarikan kesimpulannya masih sah.",
  PPU: "Bisakah kamu sebutkan 1 contoh kalimat nyata yang memakai makna kata atau pola frasa tersebut?",
  PBM: "Aturan EYD V atau tanda baca apa yang paling sering bikin siswa terpeleset di bagian ini?",
  PK: "Kalau nilai variabelnya diubah menjadi negatif atau nol, apakah hubungan aljabar yang kamu jelaskan masih berlaku?",
  LBI: "Bagaimana caramu membedakan mana fakta teks dan mana opini penulis pada paragraf tentang topik ini?",
  LBE: "In one short sentence, how would you spot the author's tone or main clue for this concept in a reading passage?",
  PM: "Langkah pertama apa yang kamu lakukan untuk mengubah cerita soal topik ini menjadi model matematika?",
};

function buildFallbackFeynmanReply(
  subtestCode: string,
  topic: string,
  explanation: string,
  historyCount: number
): { reply: string; stars: number; summaryFeedback: string } {
  const lower = explanation.toLowerCase();
  const hasReasoning =
    /(karena|sebab|artinya|contoh|misal|jadi|sehingga|rumus|prinsip|because|therefore|since|example)/.test(
      lower
    );
  const len = explanation.trim().length;
  let stars = 3;
  if (len < 45) stars = 2;
  else if (len >= 130 && hasReasoning) stars = historyCount >= 2 ? 5 : 4;
  else if (hasReasoning || len >= 95) stars = 4;

  const opener =
    stars >= 4
      ? `Mantap! Penjelasanmu tentang "${topic}" (${subtestCode}) sudah runtut dan menangkap inti konsepnya.`
      : stars === 3
        ? `Awal yang bagus untuk "${topic}" (${subtestCode})! Inti gagasannya sudah mulai terlihat.`
        : `Terima kasih sudah mencoba menjelaskan "${topic}" (${subtestCode}). Supaya makin tajam, coba tambahkan alasan atau 1 contoh konkret ya!`;

  const followUp = SOCRATIC_PROMPTS[subtestCode] ?? SOCRATIC_PROMPTS.PU;
  return {
    reply: `${opener}\n\nPertanyaan Prof. Capy: ${followUp}`,
    stars,
    summaryFeedback: `Pemahaman "${topic}" (${subtestCode}) dinilai ${stars}/5 Bintang (mode respons cepat Prof. Capy).`,
  };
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
    history?: unknown;
  } | null;
  try {
    body = await request.json();
  } catch {
    return fail("Body JSON tidak valid.", 400);
  }
  // `null`/array/primitive JSON would crash on property access below.
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return fail("Body JSON tidak valid.", 400);
  }

  const mode = body.mode === "micro-steps" ? "micro-steps" : "feynman";
  const subtestCode = String(body.subtest ?? "PU").trim().toUpperCase();
  const subtestLabel = SUBTEST_LABELS[subtestCode] ?? SUBTEST_LABELS.PU;
  const topic = String(body.topic ?? "").trim().slice(0, 140);
  const topicGroup = String(body.topicGroup ?? "").trim().slice(0, 120);
  const explanation = String(body.explanation ?? "").trim().slice(0, 4000);
  // Validate every element: a null/odd entry used to throw outside any try/catch -> HTML 500.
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
      "Kamu adalah Prof. Capy, asisten belajar UTBK-SNBT 2027 yang ramah dan praktis.",
      `Siswa merasa bingung atau berat untuk mulai belajar submateri "${topic}"${topicGroup ? ` (kelompok: ${topicGroup})` : ""} pada subtes ${subtestCode}.`,
      "Pecah topik ini menjadi TEPAT 3 langkah kecil berdurasi 5 menit masing-masing agar sangat mudah dimulai (low-friction).",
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

  if (!topic || !explanation) return fail("Isi topik dan penjelasanmu untuk Prof. Capy.", 400);

  const feynmanFallback = () => {
    const fb = buildFallbackFeynmanReply(subtestCode, topic, explanation, history.length);
    return NextResponse.json({
      ok: true,
      source: "fallback",
      reply: fb.reply,
      stars: fb.stars,
      summaryFeedback: fb.summaryFeedback,
    });
  };
  if (!apiKey) return feynmanFallback();

  const transcript = history
    .map((m) => `${m.role === "user" ? "Siswa" : "Prof. Capy"}: ${m.content}`)
    .join("\n");

  const systemPrompt = [
    "Kamu adalah Prof. Capy, tutor AI bergaya Socratic Feynman yang ramah, hangat, dan tajam untuk persiapan UTBK-SNBT 2027 (7 subtes, 160 soal, 195 menit).",
    `Subtes aktif: ${subtestCode} — ${subtestLabel}.`,
    `Topik yang sedang dijelaskan siswa: "${topic}".`,
    "Tugasmu:",
    "1. Evaluasi kejelasan, ketepatan konsep, dan kesederhanaan penjelasan siswa dengan skala 1 sampai 5 Bintang (1 = masih keliru/sangat kabur, 3 = cukup benar tapi ada celah, 5 = sangat jernih, akurat, dan bisa dipahami pemula).",
    "2. Berikan pujian singkat atas bagian yang sudah benar, tunjukkan celah konsep atau miskonsepsi jika ada, lalu ajukan 1 pertanyaan Socratic lanjutan yang memancing siswa memperdalam pemahamannya.",
    "3. Gunakan Bahasa Indonesia yang jelas dan menyemangati (untuk subtes LBE boleh menyisipkan istilah Bahasa Inggris secukupnya). Jangan gunakan emoji Unicode.",
    '4. Kembalikan STRICT JSON dengan format tepat: { "reply": "tanggapan lengkap Prof. Capy + 1 pertanyaan lanjutan", "stars": 1|2|3|4|5, "summaryFeedback": "ringkasan 1 kalimat untuk riwayat sesi" }',
  ].join("\n");

  const userPrompt = transcript
    ? `RIWAYAT DISKUSI:\n${transcript}\n\nPENJELASAN TERBARU SISWA:\n${explanation}`
    : `PENJELASAN SISWA:\n${explanation}`;

  const r = await callGemini(apiKey, {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 700,
      responseMimeType: "application/json",
    },
  });
  if (!r.ok) return feynmanFallback();

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(r.text || "{}") as Record<string, unknown>;
  } catch {
    return feynmanFallback();
  }

  const reply = String(parsed.reply ?? "").trim();
  if (!reply) return feynmanFallback();
  const stars = Math.min(5, Math.max(1, Math.round(Number(parsed.stars) || 3)));
  const summaryFeedback =
    String(parsed.summaryFeedback ?? "").trim() ||
    `Pemahaman topik ${topic} dinilai ${stars}/5 Bintang oleh Prof. Capy.`;

  return NextResponse.json({ ok: true, model: r.model, reply, stars, summaryFeedback });
}
