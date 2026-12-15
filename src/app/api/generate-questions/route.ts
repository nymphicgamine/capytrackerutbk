import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface GeneratedQuestionPayload {
  prompt: string;
  options: [string, string, string, string, string];
  correct_index: number;
  explanation: string;
}

const SUBTEST_UTBK_2026_GUIDE: Record<string, string> = {
  PU: "Penalaran Umum (TPS): penalaran induktif (kesesuaian pernyataan, sebab-akibat, pola umum), penalaran deduktif (silogisme, jika-maka, negasi, penalaran analitik), dan penalaran kuantitatif (perbandingan, persentase, data tabel/grafik).",
  PPU: "Pengetahuan dan Pemahaman Umum (TPS): diksi, makna kontekstual, sinonim/antonim, kepaduan paragraf, hubungan antarparagraf, dan pengetahuan umum dalam bacaan.",
  PBM: "Pemahaman Bacaan dan Menulis (TPS): PUEBI/EYD V, tanda baca, kalimat efektif, morfologi (imbuhan KTSP), sintaksis, dan inti kalimat.",
  PK: "Pengetahuan Kuantitatif (TPS): aljabar, persamaan/pertidaksamaan, fungsi, geometri, statistika, peluang, perbandingan P dan Q, serta kecukupan data.",
  LBI: "Literasi Bahasa Indonesia (LBM): pemahaman teks eksplanatif, argumentatif, ulasan, sastra, inferensi, dan simpulan bacaan sains/soshum.",
  LBE: "Literasi Bahasa Inggris (LBM): reading comprehension in English (main idea, inference, author's tone/motive, vocabulary in context, academic passages).",
  PM: "Penalaran Matematika (LBM): soal cerita kontekstual (pribadi, pekerjaan, sosial, ilmiah) yang menuntut merumuskan model matematika, menghitung, dan menafsirkan hasil.",
};

const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-2.5-flash"] as const;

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

function parseGeminiErrorMessage(status: number, rawBody: string): string {
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawBody)) {
    return "Kuota AI sedang padat sementara. Tarik napas sebentar dan coba generate soal lagi dalam 1 menit ya!";
  }
  try {
    const parsed = JSON.parse(rawBody) as {
      error?: { message?: string; status?: string };
    };
    const msg = parsed?.error?.message?.trim();
    if (msg) return `Kendala AI (${status}): ${msg}`;
  } catch {
    // Fall through to raw text snippet
  }
  return `Kendala AI (${status}): ${rawBody.slice(0, 160)}`;
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase is not configured on the server." },
      { status: 500 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required. Please log in again." },
      { status: 401 }
    );
  }

  let body: {
    title?: string;
    subtest?: string;
    rawText?: string;
    imageBase64?: string;
    imageMimeType?: string;
    count?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const title = String(body.title ?? "Study Material").trim().slice(0, 120);
  const subtest = String(body.subtest ?? "PU").trim().toUpperCase().slice(0, 20);
  const rawText = String(body.rawText ?? "").trim().slice(0, 18000);
  const count = Math.min(10, Math.max(1, Number(body.count) || 5));

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey || apiKey === "your-gemini-api-key") {
    return NextResponse.json(
      {
        ok: false,
        aiConfigured: false,
        questions: [],
        error:
          "GEMINI_API_KEY is missing in .env.local. Add GEMINI_API_KEY on the server and restart npm run dev.",
      },
      { status: 503 }
    );
  }

  const subtestGuide =
    SUBTEST_UTBK_2026_GUIDE[subtest] ??
    `Subtes ${subtest} sesuai standar resmi UTBK-SNBT 2026.`;
  const hasSourceContent = Boolean(rawText || (body.imageBase64 && body.imageMimeType));

  const instruction = hasSourceContent
    ? [
        `You are an expert UTBK-SNBT 2026 exam author for subtest "${subtest}" (${subtestGuide}).`,
        `Generate exactly ${count} high-quality UTBK-SNBT 2026 multiple-choice questions (5 options A-E, index 0-4) strictly grounded in the user's provided study material titled "${title}".`,
        "Return strictly a JSON array of objects with keys: prompt (string), options (array of exactly 5 strings without A./B. prefixes), correct_index (integer 0-4), explanation (clear step-by-step explanation in Bahasa Indonesia, or English if subtest is LBE).",
      ].join("\n")
    : [
        `You are an expert UTBK-SNBT 2026 exam author for subtest "${subtest}" (${subtestGuide}).`,
        `The user uploaded a study source titled "${title}" for subtest "${subtest}" without attached extracted text.`,
        `Generate exactly ${count} original, high-quality UTBK-SNBT 2026 multiple-choice questions (5 options A-E, index 0-4) relevant to "${title}" and subtest "${subtest}".`,
        "Vary question difficulty and include realistic UTBK-SNBT 2026 reasoning/problem-solving stems.",
        "Return strictly a JSON array of objects with keys: prompt (string), options (array of exactly 5 strings without A./B. prefixes), correct_index (integer 0-4), explanation (clear step-by-step explanation in Bahasa Indonesia, or English if subtest is LBE).",
      ].join("\n");

  const parts: Array<Record<string, unknown>> = [{ text: instruction }];

  if (rawText) {
    parts.push({ text: `USER STUDY MATERIAL:\n${rawText}` });
  }
  if (body.imageBase64 && body.imageMimeType) {
    parts.push({
      inline_data: {
        mime_type: body.imageMimeType,
        data: body.imageBase64,
      },
    });
  }

  try {
    let lastError = "Gemini API request failed.";

    for (const modelId of GEMINI_MODELS) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature: 0.45,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        lastError = parseGeminiErrorMessage(geminiRes.status, errText);
        // Fall back to gemini-2.5-flash if primary model ID is unavailable
        if ((geminiRes.status === 404 || geminiRes.status === 400) && modelId !== GEMINI_MODELS[GEMINI_MODELS.length - 1]) {
          continue;
        }
        return NextResponse.json(
          {
            ok: false,
            aiConfigured: true,
            questions: [],
            error: lastError,
          },
          { status: 502 }
        );
      }

      const geminiJson = await geminiRes.json();
      const textOut =
        geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";

      let parsed: unknown;
      try {
        parsed = JSON.parse(textOut);
      } catch {
        return NextResponse.json(
          {
            ok: false,
            aiConfigured: true,
            questions: [],
            error: `Gemini (${modelId}) returned invalid JSON output. Please try again.`,
          },
          { status: 502 }
        );
      }

      const questions = sanitizeQuestions(parsed);
      if (questions.length === 0) {
        return NextResponse.json(
          {
            ok: false,
            aiConfigured: true,
            questions: [],
            error: `Gemini (${modelId}) returned 0 valid 5-option questions. Please try again.`,
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        aiConfigured: true,
        model: modelId,
        groundedInFile: hasSourceContent,
        questions,
      });
    }

    return NextResponse.json(
      { ok: false, aiConfigured: true, questions: [], error: lastError },
      { status: 502 }
    );
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Unexpected error contacting Gemini API.";
    return NextResponse.json(
      { ok: false, aiConfigured: true, questions: [], error: msg },
      { status: 500 }
    );
  }
}
