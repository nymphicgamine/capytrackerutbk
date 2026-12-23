import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GUEST_COOKIE_NAME, isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  BurrowDatabaseError,
  ensureAndLoadBurrowData,
} from "@/lib/burrow-data";
import { buildGuestBurrowData } from "@/lib/guest";
import type { BurrowData } from "@/lib/types";

export const requireAuthenticatedBurrow = cache(async (): Promise<BurrowData> => {
  const cookieStore = await cookies();
  const hasGuestCookie = cookieStore.get(GUEST_COOKIE_NAME)?.value === "1";
  const hasSbAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  if (hasGuestCookie && !hasSbAuthCookie) {
    return buildGuestBurrowData();
  }

  if (!isSupabaseConfigured()) {
    if (hasGuestCookie) {
      return buildGuestBurrowData();
    }
    redirect("/login?setup=missing");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    if (hasGuestCookie) {
      return buildGuestBurrowData();
    }
    redirect("/login");
  }

  try {
    return await ensureAndLoadBurrowData(supabase, user);
  } catch (err) {
    if (err instanceof BurrowDatabaseError) {
      redirect("/db-setup");
    }
    throw err;
  }
});
