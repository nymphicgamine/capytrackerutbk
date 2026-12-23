export interface SupabaseEnv {
  url: string;
  anonKey: string;
  configured: boolean;
}

export function getSupabaseEnv(): SupabaseEnv {
  const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

  let url = rawUrl;
  try {
    if (rawUrl) {
      url = new URL(rawUrl).origin;
    }
  } catch {
    url = "";
  }

  const hasValidUrl =
    (url.startsWith("https://") || url.startsWith("http://")) &&
    !url.includes("your-project-ref");
  const hasValidKey =
    anonKey.length > 20 && anonKey !== "your-anon-public-key";

  return {
    url,
    anonKey,
    configured: hasValidUrl && hasValidKey,
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv().configured;
}

export function sanitizeNextPath(nextParam: string | null | undefined, fallback = "/"): string {
  if (!nextParam) return fallback;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

export const GUEST_COOKIE_NAME = "capytracker_guest";

const PUBLIC_AUTH_ROUTES = new Set([
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth/callback",
]);

const REDIRECT_IF_AUTHENTICATED = new Set([
  "/login",
  "/signup",
  "/forgot-password",
]);

const GUEST_BLOCKED_ROUTES = new Set([
  "/admin",
  "/onboarding",
  "/db-setup",
]);

export type RouteDecision =
  | { action: "allow" }
  | { action: "redirect"; pathname: string; query?: Record<string, string> };

export function decideAuthRoute(
  pathname: string,
  configured: boolean,
  isAuthenticated: boolean,
  isGuest = false
): RouteDecision {
  const isPublicAuthRoute = PUBLIC_AUTH_ROUTES.has(pathname);

  if (isAuthenticated) {
    if (REDIRECT_IF_AUTHENTICATED.has(pathname)) {
      return { action: "redirect", pathname: "/" };
    }
    return { action: "allow" };
  }

  if (isGuest) {
    if (GUEST_BLOCKED_ROUTES.has(pathname)) {
      return { action: "redirect", pathname: "/" };
    }
    return { action: "allow" };
  }

  if (!configured) {
    if (!isPublicAuthRoute) {
      return {
        action: "redirect",
        pathname: "/login",
        query: { setup: "missing" },
      };
    }
    return { action: "allow" };
  }

  if (!isPublicAuthRoute) {
    return {
      action: "redirect",
      pathname: "/login",
      query: pathname !== "/" ? { next: pathname } : undefined,
    };
  }

  return { action: "allow" };
}
