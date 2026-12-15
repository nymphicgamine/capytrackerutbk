import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-2.5-flash"] as const;

const SUBTEST_LABELS: Record<string, string> = {
  PU: "Penalaran Umum (TPS)",
  PPU: "Pengetahuan & Pemahaman Umum (TPS)",
  PBM: "Pemahaman Bacaan & Menulis (TPS)",
  PK: "Pengetahuan Kuantitatif (TPS)",
  LBI: "Literasi Bahasa Indonesia (LBM)",
  LBE: "Literasi Bahasa Inggris (LBM)",
  PM: "Penalaran Matematika (LBM)",
};

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

function parseGeminiErrorMessage(status: number, rawBody: string): string {
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(rawBody)) {
    return "Prof. Capy sedang melayani banyak pejuang UTBK (batas kuota API tercapai). Tarik napas sebentar dan coba lagi dalam 1 menit ya!";
  }
  try {
    const parsed = JSON.parse(rawBody) as { error?: { message?: string } };
    const msg = parsed?.error?.message?.trim();
    if (msg) return `Kendala AI (${status}): ${msg}`;
  } catch {
    // Fall through
  }
  return `Kendala AI (${status}): ${rawBody.slice(0, 160)}`;
}

function buildFallbackMicroSteps(topic: string, topicGroup?: string): string[] {
  const ctx = topicGroup ? `${topic} (${topicGroup})` : topic;
  return [
    `5 Menit 1 — Peta Konsep: Baca ringkasan definisi inti & 2 contoh paling dasar dari ${ctx}.`,
    `5 Menit 2 — Latihan Ringan: Kerjakan 2 soal tingkat mudah tanpa timer sambil catat pola atau jebakan utamanya.`,
    `5 Menit 3 — Cek Paham: Tutup catatan lalu jelaskan 1 kalimat inti ${topic} ke dirimu sendiri atau Prof. Capy.`,
  ];
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase belum dikonfigurasi di server." },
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
      { ok: false, error: "Silakan login terlebih dahulu." },
      { status: 401 }
    );
  }

  let body: {
    mode?: "feynman" | "micro-steps";
    subtest?: string;
    topic?: string;
    topicGroup?: string;
    explanation?: string;
    history?: IncomingMessage[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Body JSON tidak valid." },
      { status: 400 }
    );
  }

  const mode = body.mode === "micro-steps" ? "micro-steps" : "feynman";
  const subtestCode = String(body.subtest ?? "PU").trim().toUpperCase();
  const subtestLabel = SUBTEST_LABELS[subtestCode] ?? SUBTEST_LABELS.PU;
  const topic = String(body.topic ?? "").trim().slice(0, 140);
  const topicGroup = String(body.topicGroup ?? "").trim().slice(0, 120);
  const explanation = String(body.explanation ?? "").trim().slice(0, 4000);
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

  if (mode === "micro-steps") {
    if (!topic) {
      return NextResponse.json(
        { ok: false, error: "Nama submateri tidak boleh kosong." },
        { status: 400 }
      );
    }

    const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
    if (!apiKey || apiKey === "your-gemini-api-key") {
      return NextResponse.json({
        ok: true,
        source: "fallback",
        steps: buildFallbackMicroSteps(topic, topicGroup),
      });
    }

    const microPrompt = [
      "Kamu adalah Prof. Capy, asisten belajar UTBK-SNBT 2026 yang ramah dan praktis.",
      `Siswa merasa bingung atau berat untuk mulai belajar submateri "${topic}"${topicGroup ? ` (kelompok: ${topicGroup})` : ""} pada subtes ${subtestCode}.`,
      "Pecah topik ini menjadi TEPAT 3 langkah kecil berdurasi 5 menit masing-masing agar sangat mudah dimulai (low-friction).",
      "Gunakan Bahasa Indonesia yang santai, jelas, dan konkret. Jangan pakai emoji Unicode.",
      'Kembalikan STRICT JSON: { "steps": ["5 Menit 1: ...", "5 Menit 2: ...", "5 Menit 3: ..."] }',
    ].join("\n");

    try {
      for (const modelId of GEMINI_MODELS) {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: microPrompt }] }],
              generationConfig: {
                temperature: 0.4,
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (!geminiRes.ok) {
          if (
            (geminiRes.status === 404 || geminiRes.status === 400) &&
            modelId !== GEMINI_MODELS[GEMINI_MODELS.length - 1]
          ) {
            continue;
          }
          return NextResponse.json({
            ok: true,
            source: "fallback",
            steps: buildFallbackMicroSteps(topic, topicGroup),
          });
        }

        const geminiJson = await geminiRes.json();
        const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
        const parsed = JSON.parse(rawText) as { steps?: unknown };
        const steps = Array.isArray(parsed.steps)
          ? parsed.steps.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
          : [];
        if (steps.length > 0) {
          return NextResponse.json({
            ok: true,
            source: "gemini",
            model: modelId,
            steps,
          });
        }
      }
    } catch {
      // Fallback below
    }

    return NextResponse.json({
      ok: true,
      source: "fallback",
      steps: buildFallbackMicroSteps(topic, topicGroup),
    });
  }

  if (!topic || !explanation) {
    return NextResponse.json(
      { ok: false, error: "Isi topik dan penjelasanmu untuk Prof. Capy." },
      { status: 400 }
    );
  }

  const apiKey = (process.env.GEMINI_API_KEY ?? "").trim();
  if (!apiKey || apiKey === "your-gemini-api-key") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "GEMINI_API_KEY belum diatur di .env.local. Tambahkan GEMINI_API_KEY lalu restart server.",
      },
      { status: 503 }
    );
  }

  const transcript = history
    .map((m) => `${m.role === "user" ? "Siswa" : "Prof. Capy"}: ${m.content}`)
    .join("\n");

  const systemPrompt = [
    "Kamu adalah Prof. Capy, tutor AI bergaya Socratic Feynman yang ramah, hangat, dan tajam untuk persiapan UTBK-SNBT 2026.",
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

  try {
    let lastError = "Gagal menghubungi Gemini API.";
    for (const modelId of GEMINI_MODELS) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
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
        if (
          (geminiRes.status === 404 || geminiRes.status === 400) &&
          modelId !== GEMINI_MODELS[GEMINI_MODELS.length - 1]
        ) {
          continue;
        }
        return NextResponse.json({ ok: false, error: lastError }, { status: 502 });
      }

      const geminiJson = await geminiRes.json();
      const rawText =
        geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        return NextResponse.json(
          { ok: false, error: `Respons JSON dari ${modelId} tidak valid.` },
          { status: 502 }
        );
      }

      const reply = String(parsed.reply ?? "").trim();
      const rawStars = Math.round(Number(parsed.stars) || 3);
      const stars = Math.min(5, Math.max(1, rawStars));
      const summaryFeedback =
        String(parsed.summaryFeedback ?? "").trim() ||
        `Pemahaman topik ${topic} dinilai ${stars}/5 Bintang oleh Prof. Capy.`;

      if (!reply) {
        return NextResponse.json(
          { ok: false, error: "Prof. Capy tidak mengembalikan jawaban. Coba lagi." },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        model: modelId,
        reply,
        stars,
        summaryFeedback,
      });
    }

    return NextResponse.json({ ok: false, error: lastError }, { status: 502 });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Terjadi kesalahan saat menghubungi Prof. Capy.";
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
