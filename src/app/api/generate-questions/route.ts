import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface GeneratedQuestionPayload {
  prompt: string;
  options: [string, string, string, string, string];
  correct_index: number;
  explanation: string;
}

function sanitizeQuestions(raw: unknown): GeneratedQuestionPayload[] {
  if (!Array.isArray(raw)) return [];
  const out: GeneratedQuestionPayload[] = [];
  for (const item of raw) {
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

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase is not configured." },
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
      { ok: false, error: "Authentication required." },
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
      { ok: false, error: "Invalid JSON body." },
      { status: 400 }
    );
  }

  const title = String(body.title ?? "Study Material").trim().slice(0, 120);
  const subtest = String(body.subtest ?? "PU").trim().slice(0, 20);
  const rawText = String(body.rawText ?? "").trim().slice(0, 18000);
  const count = Math.min(10, Math.max(1, Number(body.count) || 5));

  if (!rawText && !body.imageBase64) {
    return NextResponse.json(
      { ok: false, error: "Provide study text or an uploaded file first." },
      { status: 400 }
    );
  }

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey || apiKey === "your-gemini-api-key") {
    return NextResponse.json({
      ok: false,
      aiConfigured: false,
      questions: [],
      error:
        "GEMINI_API_KEY is not set in .env.local. Add it on the server for AI generation, or add/edit questions manually in the Question Studio.",
    });
  }

  const instruction = [
    `You are an UTBK/SNBT exam author for subtest "${subtest}".`,
    `Generate exactly ${count} multiple-choice questions (5 options A-E, index 0-4) strictly grounded ONLY in the user's provided study material titled "${title}".`,
    "Do not invent unrelated topics outside the provided material.",
    "Return strictly a JSON array of objects with keys: prompt (string), options (array of 5 strings without A./B. prefixes), correct_index (integer 0-4), explanation (clear step-by-step string in the same language as the material).",
  ].join("\n");

  const parts: Array<Record<string, unknown>> = [
    { text: instruction },
  ];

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
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json(
        {
          ok: false,
          aiConfigured: true,
          questions: [],
          error: `Gemini API returned ${geminiRes.status}: ${errText.slice(0, 180)}`,
        },
        { status: 502 }
      );
    }

    const geminiJson = await geminiRes.json();
    const textOut =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
    const parsed = JSON.parse(textOut);
    const questions = sanitizeQuestions(parsed);

    return NextResponse.json({
      ok: true,
      aiConfigured: true,
      questions,
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Failed to generate questions.";
    return NextResponse.json(
      { ok: false, aiConfigured: true, questions: [], error: msg },
      { status: 500 }
    );
  }
}
