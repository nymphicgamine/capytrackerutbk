import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { callGemini, getGeminiKey } from "@/lib/gemini";
import { CURATED_QUESTIONS, CURATED_TOPICS } from "@/lib/utbk-data";

export const maxDuration = 60;

interface GeneratedQuestionPayload {
  prompt: string;
  options: [string, string, string, string, string];
  correct_index: number;
  explanation: string;
}

const SUBTEST_UTBK_2027_GUIDE: Record<string, string> = {
  PU: "Penalaran Umum (TPS — 30 soal): penalaran induktif 10 soal (kesesuaian pernyataan, sebab-akibat, pola umum), penalaran deduktif 10 soal (silogisme, jika-maka, negasi, penalaran analitik), dan penalaran kuantitatif 10 soal (perbandingan, persentase, data tabel/grafik).",
  PPU: "Pengetahuan dan Pemahaman Umum (TPS — 20 soal): diksi, makna kontekstual, sinonim/antonim, kepaduan paragraf, hubungan antarparagraf, dan pengetahuan umum dalam bacaan.",
  PBM: "Pemahaman Bacaan dan Menulis (TPS — 20 soal): PUEBI/EYD V, tanda baca, kalimat efektif, morfologi (imbuhan KTSP), sintaksis, dan inti kalimat.",
  PK: "Pengetahuan Kuantitatif (TPS — 20 soal): aljabar, persamaan/pertidaksamaan, fungsi, geometri, statistika, peluang, perbandingan P dan Q, serta kecukupan data.",
  LBI: "Literasi Ilmu Pengetahuan (Literasi — 30 soal, menggantikan nama Literasi dalam Bahasa Indonesia): pemahaman teks eksplanatif sains/soshum, penalaran berbasis bukti ilmiah populer, argumen, inferensi, dan simpulan bacaan.",
  LBE: "Literasi Bahasa Inggris (Literasi — 20 soal): reading comprehension in English (main idea, inference, author's tone/motive, vocabulary in context, academic passages).",
  PM: "Penalaran Matematika (Literasi — 20 soal): soal cerita kontekstual (pribadi, pekerjaan, sosial, ilmiah) yang menuntut merumuskan model matematika, menghitung, dan menafsirkan hasil.",
};

function sanitizeQuestions(raw: unknown): GeneratedQuestionPayload[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).questions)
      ? ((raw as Record<string, unknown>).questions as unknown[])
      : [];

  const out: GeneratedQuestionPayload[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const prompt = String(rec.prompt ?? "").trim();
    const opts = Array.isArray(rec.options)
      ? rec.options.map((o) => String(o ?? "").trim()).filter(Boolean)
      : [];
    const correctIndex = Number(rec.correct_index);
    const explanation = String(rec.explanation ?? "").trim();
    if (
      prompt.length >= 8 &&
      opts.length === 5 &&
      Number.isInteger(correctIndex) &&
      correctIndex >= 0 &&
      correctIndex <= 4
    ) {
      out.push({
        prompt,
        options: [opts[0], opts[1], opts[2], opts[3], opts[4]],
        correct_index: correctIndex,
        explanation:
          explanation || "Periksa kembali konsep inti dari materi sumber.",
      });
    }
  }
  return out;
}

function extractPartialQuestions(rawText: string): GeneratedQuestionPayload[] {
  const out: GeneratedQuestionPayload[] = [];
  const objMatches = rawText.match(/\{[^{}]*"prompt"[^{}]*"options"\s*:\s*\[[^\]]+\][^{}]*\}/g) ?? [];
  for (const chunk of objMatches) {
    try {
      const parsed = JSON.parse(chunk);
      out.push(...sanitizeQuestions([parsed]));
    } catch {
      // Ignore partial object
    }
  }
  return out;
}

function buildFallbackQuestions(
  title: string,
  subtest: string,
  count: number,
  seedQuestions: GeneratedQuestionPayload[] = []
): GeneratedQuestionPayload[] {
  const out = [...seedQuestions];
  const seen = new Set(out.map((q) => q.prompt));

  const sameSubtest = CURATED_QUESTIONS.filter((q) => q.subtest === subtest);
  const otherSubtests = CURATED_QUESTIONS.filter((q) => q.subtest !== subtest);
  for (const q of [...sameSubtest, ...otherSubtests]) {
    if (out.length >= count) break;
    if (seen.has(q.prompt)) continue;
    seen.add(q.prompt);
    out.push({
      prompt: q.prompt,
      options: q.options,
      correct_index: q.correctIndex,
      explanation: `${q.explanation} (Referensi materi: ${title})`,
    });
  }

  const topics = CURATED_TOPICS.filter((t) => t.subtest === subtest);
  for (const topic of topics) {
    if (out.length >= count) break;
    for (const tip of topic.keyTakeaways) {
      if (out.length >= count) break;
      const prompt = `[${subtest} • ${title}] Prinsip manakah yang PALING TEPAT untuk topik "${topic.title}"?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      out.push({
        prompt,
        options: [
          tip,
          "Menghafal angka akhir tanpa memeriksa premis atau konteks soal.",
          "Mengabaikan kata penghubung dan syarat batas pada bacaan.",
          "Menyamakan semua kasus tanpa menguji kondisi kebalikannya.",
          "Memilih jawaban terpanjang meskipun tidak ada di dalam sumber.",
        ],
        correct_index: 0,
        explanation: `Prinsip inti ${topic.title}: ${tip}`,
      });
    }
  }

  return out.slice(0, count);
}

// The client also sends PDFs through this field (QuestionBankClient: image/* or application/pdf).
const ALLOWED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/webp", "application/pdf"]);
const MAX_IMAGE_BASE64_CHARS = 4_000_000; // ~3 MB binary; stays under common 4.5 MB request limits

function fail(error: string, status: number, aiConfigured?: boolean) {
  return NextResponse.json(
    { ok: false, ...(aiConfigured === undefined ? {} : { aiConfigured }), questions: [], error },
    { status }
  );
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) return fail("Supabase belum dikonfigurasi di server.", 500);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) return fail("Sesi berakhir. Silakan login lagi.", 401);

  let body: {
    title?: string;
    subtest?: string;
    rawText?: string;
    imageBase64?: string;
    imageMimeType?: string;
    count?: number;
  } | null;
  try {
    body = await request.json();
  } catch {
    return fail("Body JSON tidak valid.", 400);
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return fail("Body JSON tidak valid.", 400);
  }

  const title = String(body.title ?? "Study Material").trim().slice(0, 120);
  const subtest = String(body.subtest ?? "PU").trim().toUpperCase().slice(0, 20);
  const rawText = String(body.rawText ?? "").trim().slice(0, 18000);
  const count = Math.min(10, Math.max(1, Math.floor(Number(body.count)) || 5));

  const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64 : "";
  const imageMimeType = String(body.imageMimeType ?? "").toLowerCase();
  const hasImage = Boolean(imageBase64) && ALLOWED_IMAGE_MIME.has(imageMimeType);
  if (imageBase64.length > MAX_IMAGE_BASE64_CHARS) {
    return fail("File terlalu besar. Gunakan file di bawah 3 MB.", 413);
  }

  const apiKey = getGeminiKey();
  const sendFallback = (partial: GeneratedQuestionPayload[] = []) =>
    NextResponse.json({
      ok: true,
      aiConfigured: Boolean(apiKey),
      source: "fallback",
      groundedInFile: false,
      questions: buildFallbackQuestions(title, subtest, count, partial),
    });

  if (!apiKey) return sendFallback();

  const subtestGuide =
    SUBTEST_UTBK_2027_GUIDE[subtest] ?? `Subtes ${subtest} sesuai standar resmi UTBK-SNBT 2027.`;
  const hasSourceContent = Boolean(rawText || hasImage);

  const outputRule =
    "Return strictly a JSON array of objects with keys: prompt (string), options (array of exactly 5 strings without A./B. prefixes), correct_index (integer 0-4), explanation (concise 1-2 sentence explanation in Bahasa Indonesia, or English if subtest is LBE). Keep each question concise.";
  const instruction = hasSourceContent
    ? [
        `You are an expert UTBK-SNBT 2027 exam author for subtest "${subtest}" (${subtestGuide}).`,
        `Generate exactly ${count} concise UTBK-SNBT 2027 multiple-choice questions (5 options A-E, index 0-4) grounded in "${title}".`,
        outputRule,
      ].join("\n")
    : [
        `You are an expert UTBK-SNBT 2027 exam author for subtest "${subtest}" (${subtestGuide}).`,
        `Generate exactly ${count} concise UTBK-SNBT 2027 multiple-choice questions (5 options A-E, index 0-4) relevant to "${title}" and subtest "${subtest}".`,
        outputRule,
      ].join("\n");

  const parts: Array<Record<string, unknown>> = [{ text: instruction }];
  if (rawText) parts.push({ text: `USER STUDY MATERIAL:\n${rawText.slice(0, 8000)}` });
  if (hasImage) parts.push({ inline_data: { mime_type: imageMimeType, data: imageBase64 } });

  const r = await callGemini(apiKey, {
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.45,
      maxOutputTokens: 1500,
      responseMimeType: "application/json",
    },
  });
  if (!r.ok) return sendFallback();

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(r.text || "[]");
  } catch {
    const partial = extractPartialQuestions(r.text || "");
    return sendFallback(partial);
  }

  const questions = sanitizeQuestions(parsed);
  if (questions.length === 0) return sendFallback();

  const finalQuestions =
    questions.length < count
      ? buildFallbackQuestions(title, subtest, count, questions)
      : questions.slice(0, count);

  return NextResponse.json({
    ok: true,
    aiConfigured: true,
    model: r.model,
    groundedInFile: hasSourceContent,
    questions: finalQuestions,
  });
}
