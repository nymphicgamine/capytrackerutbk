// Shared Gemini caller for /api/feynman, /api/generate-questions, /api/adjust-schedule.
// shortcut: model list is hardcoded, move to env when the ids change again.
const GEMINI_MODELS = ["gemini-3.8-flash", "gemini-2.5-flash"] as const;
const TIMEOUT_MS = 22_000;

export function getGeminiKey(): string | null {
  const key = (process.env.GEMINI_API_KEY ?? "").trim();
  return !key || key === "your-gemini-api-key" ? null : key;
}

export type GeminiResult =
  | { ok: true; model: string; text: string }
  | { ok: false; status: number; raw: string }; // status 0 = network error / timeout

/** Tries each model with an 8s AbortController timeout; 400/404 falls through, anything else stops. */
export async function callGemini(
  apiKey: string,
  body: Record<string, unknown>
): Promise<GeminiResult> {
  let last: GeminiResult = { ok: false, status: 0, raw: "no model tried" };
  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          // Key in a header, not the URL, so it never lands in request logs.
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify(body),
          signal: controller.signal,
        }
      );
      if (res.ok) {
        const json = await res.json();
        return {
          ok: true,
          model,
          text: json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "",
        };
      }
      last = { ok: false, status: res.status, raw: await res.text() };
      if (res.status !== 400 && res.status !== 404) return last;
    } catch (err) {
      return {
        ok: false,
        status: 0,
        raw: err instanceof Error ? err.message : "Gemini request failed",
      };
    } finally {
      clearTimeout(timer);
    }
  }
  return last;
}

export function geminiErrorMessage(r: { status: number; raw: string }): string {
  if (r.status === 0) return "Layanan AI tidak merespons. Coba lagi sebentar lagi.";
  if (r.status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(r.raw)) {
    return "Kuota AI sedang padat. Tarik napas sebentar dan coba lagi dalam 1 menit ya!";
  }
  try {
    const msg = (JSON.parse(r.raw) as { error?: { message?: string } }).error?.message?.trim();
    if (msg) return `Kendala AI (${r.status}): ${msg}`;
  } catch {
    // not JSON
  }
  return `Kendala AI (${r.status}): ${r.raw.slice(0, 160)}`;
}
