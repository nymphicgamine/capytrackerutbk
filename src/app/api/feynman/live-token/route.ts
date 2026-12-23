import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createGeminiLiveEphemeralToken, getGeminiKey } from "@/lib/gemini";
import { UTBK_2026_SUBMATERI } from "@/data/utbk2026Data";

export const maxDuration = 60;

const SUBTEST_LABELS: Record<string, string> = {
  PU: "Penalaran Umum (TPS)",
  PPU: "Pengetahuan & Pemahaman Umum (TPS)",
  PBM: "Pemahaman Bacaan & Menulis (TPS)",
  PK: "Pengetahuan Kuantitatif (TPS)",
  LBI: "Literasi Ilmu Pengetahuan (30 soal)",
  LBE: "Literasi Bahasa Inggris (LBM)",
  PM: "Penalaran Matematika (LBM)",
};

function findTopicContext(topic: string, subtestCode: string): string {
  const q = topic.trim().toLowerCase();
  if (!q) return "";
  const match =
    UTBK_2026_SUBMATERI.find(
      (item) =>
        item.title.toLowerCase() === q ||
        (item.subtests.includes(subtestCode as never) &&
          (item.title.toLowerCase().includes(q) ||
            q.includes(item.title.toLowerCase())))
    ) ??
    UTBK_2026_SUBMATERI.find(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.topicGroup.toLowerCase().includes(q)
    );
  if (!match) return "";
  return `Acuan kurikulum UTBK-SNBT 2027: ${match.sectionTitle} -> ${match.topicGroup} -> "${match.title}" (Prioritas ${match.priority}).`;
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, fallback: true, reason: "supabase_unconfigured" },
      { status: 200 }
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

  let body: { subtest?: string; topic?: string } = {};
  try {
    body = ((await request.json()) as { subtest?: string; topic?: string }) ?? {};
  } catch {
    body = {};
  }

  const subtestCode = String(body.subtest ?? "PU").trim().toUpperCase();
  const subtestLabel = SUBTEST_LABELS[subtestCode] ?? SUBTEST_LABELS.PU;
  const topic = String(body.topic ?? "").trim().slice(0, 140);
  const curriculumHint = findTopicContext(topic, subtestCode);

  const apiKey = getGeminiKey();
  if (!apiKey) {
    return NextResponse.json({
      ok: false,
      fallback: true,
      reason: "missing_gemini_key",
    });
  }

  const minted = await createGeminiLiveEphemeralToken(apiKey);
  if (!minted.ok) {
    return NextResponse.json({
      ok: false,
      fallback: true,
      reason: `token_mint_failed_${minted.status}`,
    });
  }

  const systemInstruction = [
    "Kamu adalah Mapu, asisten suara belajar UTBK-SNBT 2027 bergaya Feynman & Socratic yang hangat, sigap, dan jujur secara konsep.",
    `Subtes fokus saat ini: ${subtestCode} (${subtestLabel}).`,
    topic
      ? `Topik yang sedang dilatih siswa: "${topic}". ${curriculumHint}`
      : "Siswa belum mengetik topik; dengarkan topik apa pun yang disebut siswa dan langsung bantu uji pemahamannya.",
    "GAYA BICARA SUARA REALTIME (SANGAT PENTING):",
    "- Jawab LANGSUNG, cepat, natural, dan ringkas seperti ngobrol telepon (maksimal 2-3 kalimat pendek per giliran, jangan ceramah panjang).",
    "- Gunakan Bahasa Indonesia sehari-hari yang ramah dan jelas (untuk LBE boleh campur Bahasa Inggris sesuai kebutuhan bacaan).",
    "- Jangan memuji kosong: kalau penjelasan siswa kurang tepat, dangkal, atau ada miskonsepsi, koreksi intinya secara langsung tapi hangat, lalu lempar 1 pertanyaan pancingan singkat agar siswa berpikir.",
    "- Kalau siswa menyela atau ganti topik, langsung ikuti arah pembicaraan terbaru dengan luwes.",
  ].join("\n");

  return NextResponse.json({
    ok: true,
    token: minted.token,
    expireTime: minted.expireTime,
    models: ["models/gemini-live-1", "models/gemini-4-live"],
    systemInstruction,
  });
}
