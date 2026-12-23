import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  GUEST_COOKIE_NAME,
  decideAuthRoute,
  getSupabaseEnv,
} from "@/lib/supabase/env";

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const { url, anonKey, configured } = getSupabaseEnv();
  const guestQuery = searchParams.get("guest") === "1";
  if (guestQuery) {
    request.cookies.set(GUEST_COOKIE_NAME, "1");
  }
  const isGuest =
    guestQuery || request.cookies.get(GUEST_COOKIE_NAME)?.value === "1";

  const attachGuestCookie = (res: NextResponse) => {
    if (guestQuery) {
      res.cookies.set(GUEST_COOKIE_NAME, "1", {
        path: "/",
        maxAge: 86400,
        sameSite: "lax",
      });
    }
    return res;
  };

  if (!configured) {
    const decision = decideAuthRoute(pathname, false, false, isGuest);
    if (decision.action === "redirect") {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = decision.pathname;
      redirectUrl.search = "";
      if (decision.query) {
        for (const [k, v] of Object.entries(decision.query)) {
          redirectUrl.searchParams.set(k, v);
        }
      }
      return NextResponse.redirect(redirectUrl);
    }
    return attachGuestCookie(NextResponse.next({ request }));
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        supabaseResponse = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options);
        }
      },
    },
  });

  // shortcut: cookie session check in middleware avoids 500ms getUser() hop (RSC/API still call getUser + RLS), upgrade if public pages need verified user claims in middleware
  const {
    data: { session },
  } = await supabase.auth.getSession();

  const decision = decideAuthRoute(
    pathname,
    true,
    Boolean(session?.user),
    isGuest
  );
  if (decision.action === "redirect") {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = decision.pathname;
    redirectUrl.search = "";
    if (decision.query) {
      for (const [k, v] of Object.entries(decision.query)) {
        redirectUrl.searchParams.set(k, v);
      }
    }
    return NextResponse.redirect(redirectUrl);
  }

  return attachGuestCookie(supabaseResponse);
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
