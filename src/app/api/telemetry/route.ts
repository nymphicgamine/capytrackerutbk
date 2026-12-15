import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const maxDuration = 60;

const VALID_TYPES = new Set(["page_view", "feature_use", "client_error"]);

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const rawType = String(body.eventType ?? "page_view").trim();
  if (!VALID_TYPES.has(rawType)) {
    return NextResponse.json({ ok: false, error: "Invalid eventType" }, { status: 400 });
  }

  const route = String(body.route ?? "/").trim().slice(0, 80) || "/";
  const featureName =
    typeof body.featureName === "string" ? body.featureName.trim().slice(0, 60) : null;
  const detail =
    typeof body.detail === "string" ? body.detail.trim().slice(0, 200) : null;

  const { error } = await supabase.from("app_events").insert({
    user_id: user.id,
    event_type: rawType,
    route,
    feature_name: featureName || null,
    detail: detail || null,
  });

  if (error) {
    // Telemetry must never break UX if Phase 3/5 launch migration SQL has not been applied yet.
    return NextResponse.json({ ok: true, skipped: true });
  }

  return NextResponse.json({ ok: true });
}
