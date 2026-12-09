import fs from "node:fs";
import path from "node:path";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  BurrowDatabaseError,
  SUPABASE_GRANT_FIX_SQL,
  ensureAndLoadBurrowData,
} from "@/lib/burrow-data";
import { DbSetupClient } from "./DbSetupClient";

export const dynamic = "force-dynamic";

function loadFullSchemaSql(): string {
  try {
    return fs.readFileSync(
      path.join(process.cwd(), "supabase", "schema.sql"),
      "utf8"
    );
  } catch {
    return SUPABASE_GRANT_FIX_SQL;
  }
}

export default async function DbSetupPage() {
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

  let dbErrorMsg = "";
  try {
    await ensureAndLoadBurrowData(supabase, user);
  } catch (err) {
    if (err instanceof BurrowDatabaseError) {
      dbErrorMsg = err.message;
    } else {
      throw err;
    }
  }

  if (!dbErrorMsg) {
    redirect("/");
  }

  return (
    <DbSetupClient
      errorMessage={dbErrorMsg}
      fixSql={loadFullSchemaSql()}
    />
  );
}
