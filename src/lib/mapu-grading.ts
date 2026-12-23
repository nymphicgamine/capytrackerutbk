export type MasteryLevel =
  | "Belum Paham"
  | "Mulai Paham"
  | "Cukup Kuat"
  | "Mantap";

export interface RubricBreakdown {
  accuracy: number;
  completeness: number;
  clarity: number;
  example: number;
}

export interface MapuEvaluation {
  overallScore: number;
  masteryLevel: MasteryLevel;
  rubricBreakdown: RubricBreakdown;
  missingConcepts: string[];
  misconceptions: string[];
  nextFollowUpQuestion: string;
}

export function clampScore(val: unknown, max: number, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(0, Math.round(n)));
}

export function masteryFromScore(score: number): MasteryLevel {
  if (score >= 85) return "Mantap";
  if (score >= 65) return "Cukup Kuat";
  if (score >= 40) return "Mulai Paham";
  return "Belum Paham";
}

export function scoreToStars(score: number): number {
  if (score >= 88) return 5;
  if (score >= 72) return 4;
  if (score >= 52) return 3;
  if (score >= 30) return 2;
  return 1;
}

function cleanStringList(input: unknown, maxItems = 4): string[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((v) => String(v ?? "").trim())
    .filter((v) => v.length > 0 && !/^(tidak ada|none|null|-)$/i.test(v))
    .slice(0, maxItems);
}

export function normalizeMapuEvaluation(
  raw: unknown,
  fallbackQuestion: string
): MapuEvaluation | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const rbRaw =
    obj.rubricBreakdown && typeof obj.rubricBreakdown === "object"
      ? (obj.rubricBreakdown as Record<string, unknown>)
      : null;

  if (!rbRaw && obj.overallScore === undefined) return null;

  const accuracy = clampScore(rbRaw?.accuracy, 25, 10);
  const completeness = clampScore(rbRaw?.completeness, 25, 10);
  const clarity = clampScore(rbRaw?.clarity, 25, 10);
  const example = clampScore(rbRaw?.example, 25, 5);
  const rubricSum = accuracy + completeness + clarity + example;

  // Prefer rubric sum when rubricBreakdown is present so score matches sub-scores.
  const overallScore = rbRaw
    ? clampScore(rubricSum, 100, 40)
    : clampScore(obj.overallScore, 100, 40);

  const nextFollowUpQuestion =
    String(obj.nextFollowUpQuestion ?? "").trim() || fallbackQuestion;

  return {
    overallScore,
    masteryLevel: masteryFromScore(overallScore),
    rubricBreakdown: { accuracy, completeness, clarity, example },
    missingConcepts: cleanStringList(obj.missingConcepts),
    misconceptions: cleanStringList(obj.misconceptions),
    nextFollowUpQuestion,
  };
}

const SOCRATIC_FALLBACK_BY_SUBTEST: Record<string, string> = {
  PU: "Coba beri satu contoh premis singkat, lalu tunjukkan kesimpulan mana yang sah dan mana yang keliru.",
  PPU: "Bisakah kamu buat satu kalimat contoh yang langsung memperlihatkan hubungan makna kata atau frasa ini?",
  PBM: "Bagian aturan EYD V atau tanda baca mana yang paling sering menjebak pada topik ini?",
  PK: "Kalau nilai variabelnya diganti bilangan negatif atau nol, apakah aturan yang kamu sebut masih berlaku?",
  LBI: "Bagaimana cara membedakan fakta data dan asumsi penulis saat menemukan topik ini di teks?",
  LBE: "In one short sentence, how would you identify the author's key clue for this topic in a passage?",
  PM: "Langkah pertama apa yang kamu pakai untuk mengubah soal cerita topik ini menjadi model matematika?",
};

export function getFallbackQuestion(subtestCode: string): string {
  return SOCRATIC_FALLBACK_BY_SUBTEST[subtestCode] ?? SOCRATIC_FALLBACK_BY_SUBTEST.PU;
}

/**
 * Strict deterministic fallback when Gemini is unavailable:
 * checks topic alignment, explanation depth, reasoning, and examples
 * instead of giving vague praise.
 */
export function buildFallbackMapuGrading(
  subtestCode: string,
  topic: string,
  explanation: string
): {
  reply: string;
  stars: number;
  summaryFeedback: string;
  evaluation: MapuEvaluation;
} {
  const cleanExp = explanation.trim();
  const words = cleanExp.split(/\s+/).filter(Boolean);
  const lower = cleanExp.toLowerCase();
  const topicTokens = topic
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);

  const matchedTopicToken =
    topicTokens.length === 0 || topicTokens.some((tok) => lower.includes(tok));
  const hasReasoning =
    /(karena|sebab|artinya|maka|sehingga|rumus|prinsip|syarat|ciri|jika|because|therefore|since|means)/.test(
      lower
    );
  const hasExample =
    /(contoh|misal|misalnya|seperti|ibarat|analogi|case|example|for instance)/.test(
      lower
    );
  const isTooShort = words.length < 10;
  const repeatsOnlyTopic =
    cleanExp.length <= topic.trim().length + 12 && words.length < 8;

  const accuracy = repeatsOnlyTopic
    ? 6
    : !matchedTopicToken
      ? 8
      : isTooShort
        ? 11
        : hasReasoning
          ? 18
          : 14;

  const completeness =
    words.length >= 40 && hasReasoning
      ? 19
      : words.length >= 22
        ? 14
        : words.length >= 12
          ? 10
          : 6;

  const clarity =
    words.length >= 15 && /[.!?,]/.test(cleanExp)
      ? 18
      : words.length >= 10
        ? 13
        : 8;

  const example = hasExample ? 18 : 6;
  const overallScore = accuracy + completeness + clarity + example;
  const masteryLevel = masteryFromScore(overallScore);
  const stars = scoreToStars(overallScore);
  const nextFollowUpQuestion = getFallbackQuestion(subtestCode);

  const missingConcepts: string[] = [];
  if (!hasReasoning) {
    missingConcepts.push("Alasan, prinsip kerja, atau syarat utama dari konsep belum dijelaskan.");
  }
  if (!hasExample) {
    missingConcepts.push("Belum ada contoh konkret atau analogi sederhana.");
  }
  if (words.length < 22) {
    missingConcepts.push("Penjelasan masih terlalu singkat untuk menguji kedalaman konsep.");
  }

  const misconceptions: string[] = [];
  if (repeatsOnlyTopic) {
    misconceptions.push("Penjelasan baru mengulang judul topik tanpa menguraikan maknanya.");
  } else if (!matchedTopicToken) {
    misconceptions.push(`Penjelasan belum mengaitkan istilah inti dari topik "${topic}".`);
  }

  const evaluation: MapuEvaluation = {
    overallScore,
    masteryLevel,
    rubricBreakdown: { accuracy, completeness, clarity, example },
    missingConcepts,
    misconceptions,
    nextFollowUpQuestion,
  };

  const lead =
    masteryLevel === "Mantap" || masteryLevel === "Cukup Kuat"
      ? `Penjelasanmu tentang "${topic}" sudah cukup terstruktur (${overallScore}/100 — ${masteryLevel}).`
      : `Penjelasanmu untuk "${topic}" masih perlu diperdalam (${overallScore}/100 — ${masteryLevel}).`;

  const gapNote =
    misconceptions[0] ?? missingConcepts[0] ?? "Coba pertajam dengan satu kasus uji nyata.";

  return {
    reply: `${lead} ${gapNote}\n\nPertanyaan Mapu: ${nextFollowUpQuestion}`,
    stars,
    summaryFeedback: `${topic} (${subtestCode}): ${overallScore}/100 (${masteryLevel})`,
    evaluation,
  };
}
