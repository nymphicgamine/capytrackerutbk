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

export type EphemeralTokenResult =
  | { ok: true; token: string; expireTime: string }
  | { ok: false; status: number; raw: string };

/**
 * Mints a short-lived single-session Ephemeral Token (v1beta/auth_tokens)
 * so the browser can open a low-latency Gemini Live WebSocket directly
 * without ever exposing GEMINI_API_KEY to the client.
 */
export async function createGeminiLiveEphemeralToken(
  apiKey: string
): Promise<EphemeralTokenResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  const now = Date.now();
  const expireTime = new Date(now + 20 * 60 * 1000).toISOString();
  const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString();

  try {
    const res = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/auth_tokens",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          uses: 3,
          expireTime,
          newSessionExpireTime,
        }),
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      return { ok: false, status: res.status, raw: await res.text() };
    }

    const json = (await res.json()) as { name?: string };
    const token = (json?.name ?? "").trim();
    if (!token) {
      return { ok: false, status: 500, raw: "Empty auth token name" };
    }
    return { ok: true, token, expireTime };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      raw: err instanceof Error ? err.message : "Ephemeral token request failed",
    };
  } finally {
    clearTimeout(timer);
  }
}
