import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  BurrowDatabaseError,
  ensureAndLoadBurrowData,
} from "@/lib/burrow-data";
import type { BurrowData } from "@/lib/types";

export const requireAuthenticatedBurrow = cache(async (): Promise<BurrowData> => {
  if (!isSupabaseConfigured()) {
    redirect("/login?setup=missing");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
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
