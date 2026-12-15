"use client";

import React, { useMemo, useState } from "react";
import { Activity, AlertTriangle, BarChart2, CheckCircle2, Inbox, Users } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PixelBadge, PixelButton, PixelCard, useToast } from "./ui/PixelUI";

export interface AdminEventRow {
  id: string;
  user_id: string;
  event_type: "page_view" | "feature_use" | "client_error";
  route: string;
  feature_name: string | null;
  detail: string | null;
  created_at: string;
}

export interface AdminFeedbackRow {
  id: string;
  category: string;
  message: string;
  context_route: string | null;
  context_theme: string | null;
  status: "open" | "reviewed" | "resolved";
  created_at: string;
}

export function AdminDashboardClient({
  initialEvents,
  initialFeedback,
  schemaReady,
}: {
  initialEvents: AdminEventRow[];
  initialFeedback: AdminFeedbackRow[];
  schemaReady: boolean;
}) {
  const { pushToast } = useToast();
  const [feedback, setFeedback] = useState<AdminFeedbackRow[]>(initialFeedback);
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "resolved">("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const dau24 = new Set<string>();
    const wau7 = new Set<string>();
    const viewsByRoute = new Map<string, number>();
    const featureCounts = new Map<string, number>();
    const clientErrors: AdminEventRow[] = [];

    for (const ev of initialEvents) {
      const ts = new Date(ev.created_at).getTime();
      if (!Number.isNaN(ts)) {
        if (now - ts <= dayMs) dau24.add(ev.user_id);
        if (now - ts <= 7 * dayMs) wau7.add(ev.user_id);
      }
      if (ev.event_type === "page_view") {
        viewsByRoute.set(ev.route, (viewsByRoute.get(ev.route) ?? 0) + 1);
      } else if (ev.event_type === "feature_use" && ev.feature_name) {
        featureCounts.set(ev.feature_name, (featureCounts.get(ev.feature_name) ?? 0) + 1);
      } else if (ev.event_type === "client_error") {
        clientErrors.push(ev);
      }
    }

    const topRoutes = Array.from(viewsByRoute.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    const topFeatures = Array.from(featureCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    return {
      dau24: dau24.size,
      wau7: wau7.size,
      totalViews: Array.from(viewsByRoute.values()).reduce((a, b) => a + b, 0),
      topRoutes,
      topFeatures,
      clientErrors: clientErrors.slice(0, 15),
    };
  }, [initialEvents]);

  const visibleFeedback = useMemo(
    () =>
      statusFilter === "all"
        ? feedback
        : feedback.filter((f) => f.status === statusFilter),
    [feedback, statusFilter]
  );

  async function markFeedbackStatus(id: string, status: "reviewed" | "resolved") {
    setUpdatingId(id);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("user_feedback")
        .update({ status })
        .eq("id", id);
      if (error) {
        pushToast(error.message, "error");
        return;
      }
      setFeedback((prev) => prev.map((f) => (f.id === id ? { ...f, status } : f)));
      pushToast(`Status masukan diperbarui ke ${status}.`, "success");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="min-w-0 space-y-4 rpg-appear">
      <PixelCard
        title="DEVELOPER TRAFFIC & ISSUE INBOX (/ADMIN — PHASE 3/5)"
        subtitle="Metrik anonim (DAU, page views, pemakaian fitur, log error klien) & laporan kendala Phase 3/5. Terkunci via ADMIN_EMAILS + RLS."
        badge={<PixelBadge tone="moss">PHASE 3/5 • ADMIN</PixelBadge>}
      >
        {!schemaReady && (
          <div className="mb-3 border-2 border-[#D97724] bg-[#FAF3E6] p-2.5 text-xs text-[#2D1B10]">
            Tabel telemetri &amp; laporan kendala belum aktif. Jalankan{" "}
            <code className="font-mono font-bold">supabase/phase3_5_launch_migration.sql</code>{" "}
            dan masukkan email admin ke <code className="font-mono font-bold">public.admin_emails</code>.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#3A7D44]">
              <span>DAU (24 JAM) / WAU (7 HARI)</span>
              <Users className="h-4 w-4 shrink-0" />
            </div>
            <p className="mt-1 font-retro text-3xl font-bold">
              {metrics.dau24} / {metrics.wau7}
            </p>
          </div>

          <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#D97724]">
              <span>TOTAL PAGE VIEWS</span>
              <BarChart2 className="h-4 w-4 shrink-0" />
            </div>
            <p className="mt-1 font-retro text-3xl font-bold">{metrics.totalViews}</p>
          </div>

          <div className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#c84b31]">
              <span>LOG ERROR / INBOX TERBUKA</span>
              <AlertTriangle className="h-4 w-4 shrink-0" />
            </div>
            <p className="mt-1 font-retro text-3xl font-bold">
              {metrics.clientErrors.length} / {feedback.filter((f) => f.status === "open").length}
            </p>
          </div>
        </div>
      </PixelCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <PixelCard
          title="PAGE VIEWS PER RUTE"
          badge={<PixelBadge tone="amber">{metrics.topRoutes.length} RUTE</PixelBadge>}
        >
          {metrics.topRoutes.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] py-3">Belum ada data page views.</p>
          ) : (
            <ul className="space-y-1.5 text-xs">
              {metrics.topRoutes.map(([route, count]) => (
                <li
                  key={route}
                  className="rpg-subcard flex items-center justify-between border border-[#5C4033]/35 bg-[#FAF3E6] px-2.5 py-1.5"
                >
                  <code className="font-mono font-bold truncate">{route}</code>
                  <PixelBadge tone="sky">{count} views</PixelBadge>
                </li>
              ))}
            </ul>
          )}
        </PixelCard>

        <PixelCard
          title="PEMAKAIAN FITUR & LOG ERROR RINGAN"
          badge={<Activity className="h-4 w-4 text-[#3A7D44]" />}
        >
          <div className="space-y-3 text-xs">
            <div>
              <p className="font-bold mb-1">Fitur Terpopuler:</p>
              {metrics.topFeatures.length === 0 ? (
                <p className="text-[var(--ink-muted)]">Belum ada event fitur tercatat.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {metrics.topFeatures.map(([feat, cnt]) => (
                    <PixelBadge key={feat} tone="moss">
                      {feat}: {cnt}
                    </PixelBadge>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-[#5C4033]/35 pt-2.5">
              <p className="font-bold mb-1">Error Klien Terbaru:</p>
              {metrics.clientErrors.length === 0 ? (
                <p className="text-[var(--ink-muted)]">Nol error tercatat.</p>
              ) : (
                <ul className="space-y-1 max-h-40 overflow-y-auto">
                  {metrics.clientErrors.map((err) => (
                    <li
                      key={err.id}
                      className="border border-[#c84b31]/40 bg-[#fde8e3] px-2 py-1 text-[11px] text-[#5e1b0d]"
                    >
                      <strong>{err.route}</strong>: {err.detail || "client_error"}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </PixelCard>
      </div>

      <PixelCard
        title="INBOX KRITIK & SARAN"
        badge={
          <div className="flex gap-1.5">
            {(["all", "open", "resolved"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`border px-2 py-0.5 text-[10px] font-bold uppercase cursor-pointer ${
                  statusFilter === st
                    ? "border-[#3B2314] bg-[#2D1B10] text-[#E9A825]"
                    : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      >
        {visibleFeedback.length === 0 ? (
          <div className="py-5 text-center text-xs text-[var(--ink-muted)] flex flex-col items-center gap-1">
            <Inbox className="h-5 w-5 opacity-60" />
            <span>Tidak ada masukan pada filter ini.</span>
          </div>
        ) : (
          <div className="space-y-2">
            {visibleFeedback.map((item) => (
              <div
                key={item.id}
                className="rpg-subcard border border-[#5C4033]/45 bg-[#FAF3E6] p-3 space-y-1.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PixelBadge tone={item.category === "bug" ? "berry" : "amber"}>
                      {item.category.toUpperCase()}
                    </PixelBadge>
                    <PixelBadge tone={item.status === "resolved" ? "moss" : "sky"}>
                      {item.status.toUpperCase()}
                    </PixelBadge>
                    {item.context_route && (
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {item.context_route} ({item.context_theme || "-"})
                      </span>
                    )}
                  </div>
                  {item.status !== "resolved" && (
                    <PixelButton
                      type="button"
                      size="sm"
                      variant="moss"
                      loading={updatingId === item.id}
                      onClick={() => void markFeedbackStatus(item.id, "resolved")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Tandai Selesai</span>
                    </PixelButton>
                  )}
                </div>
                <p className="leading-relaxed break-words">{item.message}</p>
              </div>
            ))}
          </div>
        )}
      </PixelCard>
    </div>
  );
}
