"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Filter,
  Gift,
  Inbox,
  PlayCircle,
  RefreshCw,
  Search,
  Sparkles,
  Star,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GUEST_READONLY_MESSAGE, isGuestUserId } from "@/lib/guest";
import { awardUserRewards } from "@/lib/progression";
import {
  UTBK_2026_SUBMATERI,
  UTBK_SECTIONS,
  UTBK_SUBTESTS,
  type ClusterCode,
  type PriorityLevel,
  type SectionCode,
  type StudyStatus,
  type SubmateriItem,
  type SubtestCode,
} from "@/data/utbk2026Data";
import {
  computeProgressPct,
  useUtbkTrackerStore,
} from "@/lib/useUtbkTrackerStore";
import type { AcceptedFriend, SharedMaterialRow } from "@/lib/types";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelModal,
  PixelProgressBar,
  useToast,
} from "./ui/PixelUI";

export function BankMateriClient({
  userId,
  profileTargetDate = null,
  senderDisplayName = "Teman Belajar",
  friends = [],
  initialSharedMaterials = [],
  initialSection,
  initialReviewOnly = false,
  initialTab = "curriculum",
}: {
  userId: string;
  profileTargetDate?: string | null;
  senderDisplayName?: string;
  friends?: AcceptedFriend[];
  initialSharedMaterials?: SharedMaterialRow[];
  initialSection?: string;
  initialReviewOnly?: boolean;
  initialTab?: "curriculum" | "shared";
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const isGuest = isGuestUserId(userId);

  const rawStore = useUtbkTrackerStore(userId, profileTargetDate);
  const { state, analytics } = rawStore;
  const updateSubmateri: typeof rawStore.updateSubmateri = (...args) => {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    rawStore.updateSubmateri(...args);
  };
  const markReviewedToday: typeof rawStore.markReviewedToday = (...args) => {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    rawStore.markReviewedToday(...args);
  };

  const [activeView, setActiveView] = useState<"curriculum" | "shared">(
    initialTab === "shared" ? "shared" : "curriculum"
  );

  // Filters: Cluster (Top Tabs: Semua A-H | TPS | LBM), Priority, Status, Subtest, < 3 stars, Search
  const [clusterTab, setClusterTab] = useState<"ALL" | ClusterCode>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | PriorityLevel>(
    "ALL"
  );
  const [statusFilter, setStatusFilter] = useState<"ALL" | StudyStatus>("ALL");
  const [subtestFilter, setSubtestFilter] = useState<"ALL" | SubtestCode>("ALL");
  const [lowStarOnly, setLowStarOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showReviewPanel, setShowReviewPanel] = useState(
    Boolean(initialReviewOnly)
  );

  // Accordion state per Bagian A-H (open requested section or Bagian A & B by default)
  const [openSections, setOpenSections] = useState<Record<SectionCode, boolean>>(
    () => {
      const validSec = UTBK_SECTIONS.some((s) => s.code === initialSection)
        ? (initialSection as SectionCode)
        : null;
      return {
        A: validSec ? validSec === "A" : true,
        B: validSec ? validSec === "B" : false,
        C: validSec === "C",
        D: validSec === "D",
        E: validSec === "E",
        F: validSec === "F",
        G: validSec === "G",
        H: validSec === "H",
      };
    }
  );

  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>(
    {}
  );
  const [microStepsById, setMicroStepsById] = useState<Record<string, string[]>>({});
  const [loadingMicroId, setLoadingMicroId] = useState<string | null>(null);

  async function handleGenerateMicroSteps(item: SubmateriItem) {
    if (microStepsById[item.id]) {
      setMicroStepsById((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      return;
    }

    setLoadingMicroId(item.id);
    try {
      const res = await fetch("/api/feynman", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "micro-steps",
          subtest: item.subtests[0] ?? "PU",
          topic: item.title,
          topicGroup: item.topicGroup,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; steps?: string[] };
      if (res.ok && json.ok && Array.isArray(json.steps) && json.steps.length > 0) {
        setMicroStepsById((prev) => ({ ...prev, [item.id]: json.steps! }));
        return;
      }
      throw new Error("Fallback");
    } catch {
      setMicroStepsById((prev) => ({
        ...prev,
        [item.id]: [
          `5 Menit 1 — Peta Konsep: Baca ringkasan definisi inti & 2 contoh paling dasar dari ${item.title}.`,
          `5 Menit 2 — Latihan Ringan: Kerjakan 2 soal mudah topik ${item.title} tanpa timer.`,
          `5 Menit 3 — Cek Paham: Tulis 1 kalimat rangkuman ${item.title} di catatanmu.`,
        ],
      }));
    } finally {
      setLoadingMicroId(null);
    }
  }

  useEffect(() => {
    if (initialSection && UTBK_SECTIONS.some((s) => s.code === initialSection)) {
      const target = initialSection as SectionCode;
      setOpenSections({
        A: target === "A",
        B: target === "B",
        C: target === "C",
        D: target === "D",
        E: target === "E",
        F: target === "F",
        G: target === "G",
        H: target === "H",
      });
    }
  }, [initialSection]);

  useEffect(() => {
    if (initialReviewOnly) {
      setShowReviewPanel(true);
    }
  }, [initialReviewOnly]);

  // Friend Sharing state
  const [sharedMaterials, setSharedMaterials] = useState<SharedMaterialRow[]>(
    initialSharedMaterials
  );
  const [giftItem, setGiftItem] = useState<SubmateriItem | null>(null);
  const [recipientId, setRecipientId] = useState<string>(
    friends[0]?.friend_id ?? ""
  );
  const [senderNote, setSenderNote] = useState("");
  const [sendingGift, setSendingGift] = useState(false);

  const unreadSharedCount = sharedMaterials.filter((m) => !m.is_read).length;

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return UTBK_SECTIONS.filter((sec) => {
      if (clusterTab !== "ALL" && !sec.clusters.includes(clusterTab)) {
        return false;
      }
      if (subtestFilter !== "ALL" && !sec.subtests.includes(subtestFilter)) {
        return false;
      }
      return true;
    }).map((sec) => {
      const allSecItems = UTBK_2026_SUBMATERI.filter(
        (i) => i.section === sec.code
      );
      const secStats = computeProgressPct(
        allSecItems,
        state.progress,
        state.weightedMode
      );

      const visibleItems = allSecItems.filter((item) => {
        const entry = state.progress[item.id];
        const st = entry?.status ?? item.defaultStatus;
        const stars = entry?.stars ?? 0;

        if (priorityFilter !== "ALL" && item.priority !== priorityFilter) {
          return false;
        }
        if (statusFilter !== "ALL" && st !== statusFilter) {
          return false;
        }
        if (lowStarOnly && !(stars >= 1 && stars < 3)) {
          return false;
        }
        if (
          q &&
          !item.title.toLowerCase().includes(q) &&
          !item.topicGroup.toLowerCase().includes(q) &&
          !sec.title.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });

      return {
        section: sec,
        allSecItems,
        visibleItems,
        secStats,
      };
    });
  }, [
    clusterTab,
    subtestFilter,
    priorityFilter,
    statusFilter,
    lowStarOnly,
    searchQuery,
    state.progress,
    state.weightedMode,
  ]);

  const activeDrawerFilterCount =
    (priorityFilter !== "ALL" ? 1 : 0) +
    (statusFilter !== "ALL" ? 1 : 0) +
    (subtestFilter !== "ALL" ? 1 : 0) +
    (lowStarOnly ? 1 : 0);

  const hasActiveFilter =
    activeDrawerFilterCount > 0 || searchQuery.trim().length > 0;

  async function handleStatusChange(item: SubmateriItem, next: StudyStatus) {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    const prev = state.progress[item.id]?.status ?? item.defaultStatus;
    updateSubmateri(item.id, { status: next }, true);

    if (next === "Selesai" && prev !== "Selesai" && userId) {
      try {
        const supabase = createSupabaseBrowserClient();
        const res = await awardUserRewards(supabase, userId, 15, 5);
        pushToast(
          res.data?.leveledUp
            ? `Selesai! +15 XP & +5 Koin • NAIK LEVEL Lv.${res.data.level}`
            : `"${item.title}" selesai! +15 XP & +5 Koin`,
          "success"
        );
        router.refresh();
      } catch {
        pushToast(`"${item.title}" ditandai Selesai!`, "success");
      }
    }
  }

  async function handleOpenSharedTab() {
    setActiveView("shared");
    if (isGuest) return;
    const unreadIds = sharedMaterials.filter((m) => !m.is_read).map((m) => m.id);
    if (unreadIds.length === 0) return;
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("shared_materials")
        .update({ is_read: true })
        .in("id", unreadIds)
        .eq("recipient_id", userId);
      if (!error) {
        setSharedMaterials((prev) =>
          prev.map((m) => ({ ...m, is_read: true }))
        );
        router.refresh();
      }
    } catch {
      // Ignore offline error
    }
  }

  async function handleSendGift(e: React.FormEvent) {
    e.preventDefault();
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    if (!giftItem || !recipientId) return;
    setSendingGift(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const secObj = UTBK_SECTIONS.find((s) => s.code === giftItem.section);
      const playlistUrl = secObj?.videos[0]?.url ?? null;
      const { error } = await supabase.from("shared_materials").insert({
        sender_id: userId,
        recipient_id: recipientId,
        sender_name: senderDisplayName,
        subtest: giftItem.subtests.join(", "),
        title: `${giftItem.topicGroup}: ${giftItem.title}`,
        summary: `${giftItem.sectionTitle} (${giftItem.priority})`,
        youtube_url: playlistUrl,
        sender_note: senderNote.trim().slice(0, 240),
      });
      if (error) {
        pushToast(error.message, "error");
        return;
      }
      await awardUserRewards(supabase, userId, 15, 0);
      pushToast(`Materi "${giftItem.title}" terkirim ke teman! (+15 XP)`, "success");
      setGiftItem(null);
      setSenderNote("");
      router.refresh();
    } finally {
      setSendingGift(false);
    }
  }

  return (
    <div className="min-w-0 space-y-5">
      <PixelCard
        title="BANK MATERI UTBK 2027 (BAGIAN A–H)"
        badge={
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <PixelButton
              type="button"
              size="sm"
              className="flex-1 sm:flex-none"
              variant={activeView === "curriculum" ? "primary" : "secondary"}
              onClick={() => setActiveView("curriculum")}
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>Kurikulum A–H</span>
            </PixelButton>
            {friends.length > 0 || sharedMaterials.length > 0 ? (
              <PixelButton
                type="button"
                size="sm"
                className="flex-1 sm:flex-none"
                variant={activeView === "shared" ? "moss" : "secondary"}
                onClick={handleOpenSharedTab}
              >
                <Inbox className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Kiriman Teman (
                  {unreadSharedCount > 0
                    ? `${unreadSharedCount} Baru`
                    : sharedMaterials.length}
                  )
                </span>
              </PixelButton>
            ) : null}
          </div>
        }
      >
        {activeView === "curriculum" ? (
          <div className="space-y-4">
            {/* Top Cluster Tabs: Semua A–H | TPS | LBM + Jadwal Review Button */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#5C4033]/25 pb-4">
              <div
                role="tablist"
                aria-label="Filter Kelompok Kurikulum"
                className="flex flex-wrap gap-2"
              >
                {(
                  [
                    {
                      id: "ALL" as const,
                      label: "Semua A–H",
                    },
                    {
                      id: "TPS" as const,
                      label: "TPS (90 Soal)",
                    },
                    {
                      id: "LBM" as const,
                      label: "LBM (70 Soal)",
                    },
                  ] as const
                ).map((tab) => {
                  const active = clusterTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setClusterTab(tab.id)}
                      className={`inline-flex min-h-[42px] sm:min-h-[38px] items-center justify-center gap-2 whitespace-nowrap border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? "border-[#3B2314] bg-[#2D1B10] text-[#E9A825] font-bold"
                          : "rpg-subcard border-[#5C4033]/40 bg-[#FAF3E6] text-[#2D1B10] hover:border-[#3B2314]"
                      }`}
                    >
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowReviewPanel((p) => !p)}
                className={`inline-flex min-h-[42px] sm:min-h-[38px] w-full sm:w-auto items-center justify-center gap-1.5 whitespace-nowrap shrink-0 border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  showReviewPanel
                    ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9]"
                    : "border-[#5C4033]/40 bg-[#FAF3E6] rpg-subcard text-[#2D1B10] hover:border-[#3B2314]"
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                <span>Jadwal Review ({analytics.reviewQueue.length})</span>
              </button>
            </div>

            {/* Jadwal Review Panel (1–2 stars or > 7 days unreviewed) */}
            {showReviewPanel && (
              <div className="rpg-subcard border border-[#D97724]/60 bg-[#FAF3E6] p-3 sm:p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 text-[#D97724]" />
                      <h3 className="font-pixel text-[10px] text-[#D97724]">
                        JADWAL REVIEW ULANG
                      </h3>
                    </div>
                    <p className="text-xs text-[#6e4e37]">
                      1–2 Bintang atau &gt; 7 hari belum direview
                    </p>
                  </div>
                  <span className="whitespace-nowrap shrink-0 text-xs font-bold">
                    {analytics.reviewQueue.length} Submateri
                  </span>
                </div>

                {analytics.reviewQueue.length === 0 ? (
                  <p className="text-xs text-[#6e4e37]">
                    Semua materi yang sudah dipelajari masih segar (direview dalam 7
                    hari terakhir dan tidak ada yang 1–2 Bintang).
                  </p>
                ) : (
                  <ul className="max-h-64 divide-y divide-[#5C4033]/20 overflow-y-auto border border-[#5C4033]/40 bg-[#FFFDF9] rpg-surface">
                    {analytics.reviewQueue.map(({ item, entry, reason }) => (
                      <li
                        key={item.id}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 p-3 sm:px-4 text-xs"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="whitespace-nowrap font-pixel text-[8px] text-[#D97724]">
                              {item.section} • {item.priority}
                            </span>
                            <strong className="capitalize">{item.title}</strong>
                          </div>
                          <p className="text-[11px] text-[#6e4e37]">
                            {item.topicGroup} — {reason}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
                          <span className="whitespace-nowrap text-[11px] text-[#6e4e37]">
                            {entry?.stars ? `${entry.stars} Bintang` : "Belum dinilai"}
                          </span>
                          <PixelButton
                            type="button"
                            variant="moss"
                            size="sm"
                            onClick={() => {
                              markReviewedToday(item.id);
                              pushToast(
                                `"${item.title}" ditandai sudah direview hari ini!`,
                                "success"
                              );
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>Sudah Direview</span>
                          </PixelButton>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Calm Search Bar + Collapsible Secondary Filters */}
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8c583a]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari submateri, topik, atau bagian..."
                    aria-label="Cari submateri"
                    className="pixel-input min-h-[42px] w-full pl-9 pr-3 py-2 text-sm sm:text-xs"
                  />
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen((p) => !p)}
                    aria-expanded={filtersOpen}
                    className={`flex-1 sm:flex-none inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      filtersOpen || activeDrawerFilterCount > 0
                        ? "border-[#3B2314] bg-[#2D1B10] text-[#E9A825] font-bold"
                        : "border-[#5C4033]/35 bg-[#FAF3E6] rpg-subcard text-[var(--ink-primary)] hover:border-[#3B2314]"
                    }`}
                  >
                    <Filter className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Filter{activeDrawerFilterCount > 0 ? ` (${activeDrawerFilterCount})` : ""}
                    </span>
                  </button>

                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setPriorityFilter("ALL");
                        setStatusFilter("ALL");
                        setSubtestFilter("ALL");
                        setLowStarOnly(false);
                        setSearchQuery("");
                      }}
                      className="min-h-[42px] whitespace-nowrap shrink-0 border border-[#5C4033]/35 bg-[#FFFDF9] rpg-surface px-3 py-2 text-xs font-semibold hover:bg-[#E9A825] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {filtersOpen && (
                <div className="rpg-subcard grid grid-cols-1 gap-2.5 border border-[#5C4033]/30 bg-[#FAF3E6] p-3 sm:grid-cols-2 lg:grid-cols-3">
                  <select
                    aria-label="Filter Prioritas"
                    value={priorityFilter}
                    onChange={(e) =>
                      setPriorityFilter(e.target.value as "ALL" | PriorityLevel)
                    }
                    className="pixel-input min-h-[42px] w-full px-3 py-2 text-sm sm:text-xs font-semibold cursor-pointer"
                  >
                    <option value="ALL">Semua Prioritas</option>
                    <option value="P1">Prioritas P1 (Wajib)</option>
                    <option value="P2">Prioritas P2 (Penguat)</option>
                    <option value="P3">Prioritas P3 (Pelengkap)</option>
                  </select>

                  <select
                    aria-label="Filter Status"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as "ALL" | StudyStatus)
                    }
                    className="pixel-input min-h-[42px] w-full px-3 py-2 text-sm sm:text-xs font-semibold cursor-pointer"
                  >
                    <option value="ALL">Semua Status</option>
                    <option value="Belum">Status: Belum</option>
                    <option value="Sedang">Status: Sedang</option>
                    <option value="Selesai">Status: Selesai</option>
                  </select>

                  <select
                    aria-label="Filter Subtes"
                    value={subtestFilter}
                    onChange={(e) =>
                      setSubtestFilter(e.target.value as "ALL" | SubtestCode)
                    }
                    className="pixel-input min-h-[42px] w-full px-3 py-2 text-sm sm:text-xs font-semibold cursor-pointer"
                  >
                    <option value="ALL">Semua 7 Subtes</option>
                    {UTBK_SUBTESTS.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.code} — {st.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setLowStarOnly((p) => !p)}
                    aria-pressed={lowStarOnly}
                    className={`sm:col-span-2 lg:col-span-3 inline-flex min-h-[42px] items-center justify-center gap-1.5 border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      lowStarOnly
                        ? "border-[#3B2314] bg-[#D97724] text-[#FFFDF9] font-bold"
                        : "border-[#5C4033]/35 bg-[#FFFDF9] text-[#2D1B10] rpg-surface hover:border-[#3B2314]"
                    }`}
                  >
                    <Star className="h-3.5 w-3.5 shrink-0" />
                    <span>Hanya tampilkan materi &lt; 3 Bintang</span>
                  </button>
                </div>
              )}
            </div>

            {/* Accordion per Section (Bagian A–H) */}
            <div className="space-y-4">
              {filteredSections.map(
                ({ section, visibleItems, secStats }) => {
                  if (hasActiveFilter && visibleItems.length === 0) {
                    return null;
                  }
                  const isOpen =
                    hasActiveFilter || Boolean(openSections[section.code]);

                  const groupedByTopic: {
                    topicGroup: string;
                    items: SubmateriItem[];
                  }[] = [];
                  for (const item of visibleItems) {
                    const last = groupedByTopic[groupedByTopic.length - 1];
                    if (last && last.topicGroup === item.topicGroup) {
                      last.items.push(item);
                    } else {
                      groupedByTopic.push({
                        topicGroup: item.topicGroup,
                        items: [item],
                      });
                    }
                  }

                  return (
                    <section
                      key={section.code}
                      className="rpg-surface min-w-0 border border-[#5C4033]/50 bg-[#FFFDF9]"
                    >
                      {/* Accordion Header */}
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSections((prev) => ({
                            ...prev,
                            [section.code]: !prev[section.code],
                          }))
                        }
                        aria-expanded={isOpen}
                        className="rpg-subcard flex w-full flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#5C4033]/25 bg-[#FAF3E6] p-3 sm:p-4 text-left cursor-pointer"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center border border-[#5C4033]/50 bg-[#2D1B10] text-[#E9A825]">
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm sm:text-base font-bold leading-snug break-words">
                              {section.title}
                            </h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {section.clusters.map((cl) => (
                                <PixelBadge
                                  key={cl}
                                  tone={cl === "TPS" ? "amber" : "moss"}
                                >
                                  {cl}
                                </PixelBadge>
                              ))}
                              {section.subtests.map((st) => (
                                <PixelBadge key={st} tone="wood">
                                  {st}
                                </PixelBadge>
                              ))}
                              {section.allNew && (
                                <PixelBadge tone="berry">BARU SEMUA</PixelBadge>
                              )}
                            </div>
                            <p className="mt-1.5 text-xs text-[#6e4e37] leading-relaxed">
                              {section.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="w-full sm:w-48 shrink-0">
                          <PixelProgressBar
                            value={secStats.completed}
                            max={secStats.total}
                            label={`${secStats.pct}% Selesai`}
                            tone={secStats.pct >= 80 ? "moss" : "amber"}
                          />
                        </div>
                      </button>

                      {isOpen && (
                        <div className="p-3 sm:p-5 space-y-4">
                          {/* Curated YouTube Playlists (Alternatifa.Project, etc.) */}
                          <div className="rpg-subcard border border-[#5C4033]/40 bg-[#FAF3E6] p-3 sm:p-3.5">
                            <p className="mb-2.5 font-pixel text-[9px] text-[#6e4e37]">
                              PLAYLIST VIDEO BAGIAN {section.code}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {section.videos.map((vid) => (
                                <a
                                  key={`${section.code}-${vid.title}`}
                                  href={vid.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`inline-flex min-h-[40px] items-center gap-1.5 border px-3 py-2 text-xs font-semibold transition-colors ${
                                    vid.isAlternatifa
                                      ? "border-[#3B2314] bg-[#3A7D44] text-[#FFFDF9] hover:brightness-110"
                                      : "border-[#5C4033]/40 bg-[#FFFDF9] text-[#2D1B10] rpg-surface hover:border-[#3B2314]"
                                  }`}
                                >
                                  <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                                  <span className="break-words">{vid.title}</span>
                                  <ExternalLink className="h-3 w-3 shrink-0 opacity-80" />
                                </a>
                              ))}
                            </div>
                          </div>

                          {/* Topic Groups & Individual Submateri Rows */}
                          <div className="space-y-4">
                            {groupedByTopic.map(({ topicGroup, items }) => {
                              const sample = items[0];
                              return (
                                <div
                                  key={topicGroup}
                                  className="border border-[#5C4033]/40"
                                >
                                  <div className="rpg-subcard flex flex-wrap items-center justify-between gap-2 border-b border-[#5C4033]/25 bg-[#FAF3E6] p-3 sm:px-4 sm:py-2.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-xs sm:text-sm font-bold">
                                        {topicGroup}
                                      </span>
                                      <PixelBadge
                                        tone={
                                          sample.priority === "P1"
                                            ? "berry"
                                            : sample.priority === "P2"
                                              ? "amber"
                                              : "sky"
                                        }
                                      >
                                        {sample.priority}
                                      </PixelBadge>
                                      {sample.isNew && (
                                        <PixelBadge tone="moss">BARU</PixelBadge>
                                      )}
                                    </div>
                                    <span className="whitespace-nowrap shrink-0 text-[11px] font-semibold text-[#6e4e37]">
                                      {items.length} Submateri
                                    </span>
                                  </div>

                                  <ul className="divide-y divide-[#5C4033]/20">
                                    {items.map((item) => {
                                      const entry = state.progress[item.id];
                                      const curStatus =
                                        entry?.status ?? item.defaultStatus;
                                      const curStars = entry?.stars ?? 0;
                                      const curNote = entry?.note ?? "";
                                      const curReviewed =
                                        entry?.last_reviewed_at ?? null;
                                      const noteOpen =
                                        Boolean(expandedNotes[item.id]) ||
                                        curNote.length > 0;

                                      return (
                                        <li
                                          key={item.id}
                                          className="p-3 sm:px-4 sm:py-3.5 transition-colors hover:bg-[#FAF3E6]/45"
                                        >
                                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                            {/* Left: Title & Quick Actions */}
                                            <div className="min-w-0 flex-1">
                                              <div className="flex flex-wrap items-center gap-1.5">
                                                <span
                                                  className={`text-sm font-semibold capitalize break-words ${
                                                    curStatus === "Selesai"
                                                      ? "text-[#3A7D44] line-through"
                                                      : ""
                                                  }`}
                                                >
                                                  {item.title}
                                                </span>
                                                <span className="whitespace-nowrap shrink-0 border border-[#5C4033]/40 px-1.5 py-0.5 font-pixel text-[8px]">
                                                  {item.priority}
                                                </span>
                                                {item.isNew && (
                                                  <span className="whitespace-nowrap shrink-0 border border-[#D97724]/60 bg-[#D97724]/15 px-1.5 py-0.5 font-pixel text-[8px] text-[#D97724]">
                                                    BARU
                                                  </span>
                                                )}
                                              </div>

                                              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#6e4e37]">
                                                <span className="inline-flex items-center gap-1 text-[11px]">
                                                  <Clock className="h-3 w-3 shrink-0" />
                                                  <span>
                                                    Review:{" "}
                                                    {curReviewed || "Belum ada"}
                                                  </span>
                                                </span>

                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    markReviewedToday(item.id)
                                                  }
                                                  className="inline-flex min-h-[36px] sm:min-h-[28px] items-center border border-[#3A7D44]/40 bg-[#e7f6e9]/70 px-2.5 py-1 text-xs font-semibold text-[#23572b] hover:bg-[#d8f0dc] cursor-pointer"
                                                >
                                                  Tandai Review
                                                </button>

                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setExpandedNotes((p) => ({
                                                      ...p,
                                                      [item.id]: !p[item.id],
                                                    }))
                                                  }
                                                  className="inline-flex min-h-[36px] sm:min-h-[28px] items-center border border-[#D97724]/40 bg-[#FAF3E6] rpg-subcard px-2.5 py-1 text-xs font-semibold text-[#b85f14] hover:border-[#D97724] cursor-pointer"
                                                >
                                                  {noteOpen
                                                    ? "Tutup Catatan"
                                                    : "+ Catatan"}
                                                </button>

                                                {friends.length > 0 && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setGiftItem(item)
                                                    }
                                                    className="inline-flex min-h-[36px] sm:min-h-[28px] items-center gap-1 border border-[#5C4033]/35 bg-[#FAF3E6] rpg-subcard px-2.5 py-1 text-xs font-semibold text-[#6e4e37] hover:border-[#3B2314] cursor-pointer"
                                                  >
                                                    <Gift className="h-3 w-3 shrink-0" />
                                                    <span>Kirim</span>
                                                  </button>
                                                )}

                                                <button
                                                  type="button"
                                                  disabled={loadingMicroId === item.id}
                                                  onClick={() =>
                                                    void handleGenerateMicroSteps(item)
                                                  }
                                                  className="inline-flex min-h-[36px] sm:min-h-[28px] items-center gap-1 border border-[#5C4033]/35 bg-[#FAF3E6] rpg-subcard px-2.5 py-1 text-xs font-semibold text-[#2D1B10] hover:border-[#D97724] cursor-pointer disabled:opacity-50"
                                                >
                                                  <Sparkles className="h-3 w-3 shrink-0 text-[#D97724]" />
                                                  <span>
                                                    {loadingMicroId === item.id
                                                      ? "Menyiapkan..."
                                                      : microStepsById[item.id]
                                                        ? "Tutup Langkah"
                                                        : "Pecah 5 Menit"}
                                                  </span>
                                                </button>
                                              </div>
                                            </div>

                                            {/* Right: 1–5 Bintang + Status (Belum/Sedang/Selesai) */}
                                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                              <div
                                                role="group"
                                                aria-label={`Rating bintang untuk ${item.title}`}
                                                className="inline-flex min-h-[40px] sm:min-h-[34px] items-center gap-0.5 border border-[#5C4033]/40 bg-[#FAF3E6] rpg-subcard px-1.5"
                                              >
                                                {[1, 2, 3, 4, 5].map((starVal) => {
                                                  const filled =
                                                    starVal <= curStars;
                                                  return (
                                                    <button
                                                      key={starVal}
                                                      type="button"
                                                      title={`${starVal} Bintang`}
                                                      aria-label={`${starVal} Bintang`}
                                                      onClick={() =>
                                                        updateSubmateri(
                                                          item.id,
                                                          {
                                                            stars:
                                                              curStars ===
                                                              starVal
                                                                ? 0
                                                                : starVal,
                                                          },
                                                          true
                                                        )
                                                      }
                                                      className="flex min-h-[36px] min-w-[28px] sm:min-h-[30px] sm:min-w-[24px] items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                                                    >
                                                      <Star
                                                        className={`h-4 w-4 sm:h-3.5 sm:w-3.5 ${
                                                          filled
                                                            ? "fill-[#E9A825] text-[#3B2314]"
                                                            : "text-[#8c583a]/50"
                                                        }`}
                                                      />
                                                    </button>
                                                  );
                                                })}
                                              </div>

                                              <div
                                                role="group"
                                                aria-label={`Status belajar ${item.title}`}
                                                className="flex flex-1 sm:flex-none border border-[#5C4033]/40"
                                              >
                                                {(
                                                  [
                                                    "Belum",
                                                    "Sedang",
                                                    "Selesai",
                                                  ] as StudyStatus[]
                                                ).map((stOpt) => {
                                                  const active =
                                                    curStatus === stOpt;
                                                  const activeStyle =
                                                    stOpt === "Selesai"
                                                      ? "bg-[#3A7D44] text-[#FFFDF9]"
                                                      : stOpt === "Sedang"
                                                        ? "bg-[#D97724] text-[#FFFDF9]"
                                                        : "bg-[#2D1B10] text-[#E9A825]";
                                                  return (
                                                    <button
                                                      key={stOpt}
                                                      type="button"
                                                      onClick={() =>
                                                        void handleStatusChange(
                                                          item,
                                                          stOpt
                                                        )
                                                      }
                                                      className={`flex-1 sm:flex-none min-h-[40px] sm:min-h-[34px] whitespace-nowrap px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                                        active
                                                          ? `${activeStyle} font-bold`
                                                          : "bg-[#FFFDF9] text-[#2D1B10] rpg-surface hover:bg-[#FAF3E6]"
                                                      }`}
                                                    >
                                                      {stOpt}
                                                    </button>
                                                  );
                                                })}
                                              </div>
                                            </div>
                                          </div>

                                          {microStepsById[item.id] && (
                                            <div className="mt-3 border border-[#3A7D44]/50 bg-[#e7f6e9] p-3 text-xs sm:text-sm text-[#173a1d] space-y-1.5">
                                              <p className="font-pixel text-[9px] text-[#23572b]">
                                                3 LANGKAH KECIL (5 MENIT)
                                              </p>
                                              <ol className="list-decimal pl-4 space-y-1 leading-relaxed">
                                                {microStepsById[item.id].map((step, sIdx) => (
                                                  <li key={sIdx}>{step}</li>
                                                ))}
                                              </ol>
                                            </div>
                                          )}

                                          {noteOpen && (
                                            <div className="mt-3">
                                              <input
                                                type="text"
                                                value={curNote}
                                                onChange={(e) =>
                                                  updateSubmateri(item.id, {
                                                    note: e.target.value,
                                                  })
                                                }
                                                placeholder="Tulis catatan rumus penting, jebakan soal, atau rangkuman singkat..."
                                                aria-label={`Catatan pribadi ${item.title}`}
                                                className="pixel-input min-h-[42px] w-full px-3 py-2 text-sm sm:text-xs"
                                              />
                                            </div>
                                          )}
                                        </li>
                                      );
                                    })}
                                  </ul>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </section>
                  );
                }
              )}
            </div>
          </div>
        ) : (
          /* KIRIMAN TEMAN TAB */
          <div className="space-y-4">
            {sharedMaterials.length === 0 ? (
              <p className="rpg-subcard border border-[#5C4033]/50 bg-[#FAF3E6] p-6 text-center text-xs text-[#6e4e37]">
                Belum ada kiriman materi dari teman. Kamu bisa mengirim topik
                belajar ke teman dari daftar Bank Materi atau obrolan kabin.
              </p>
            ) : (
              sharedMaterials.map((item) => (
                <article
                  key={item.id}
                  className="rpg-subcard border border-[#5C4033]/40 bg-[#FAF3E6] p-3 sm:p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PixelBadge tone="sky">
                      DARI {item.sender_name.toUpperCase()}
                    </PixelBadge>
                    <PixelBadge tone="amber">{item.subtest}</PixelBadge>
                  </div>
                  <h3 className="text-sm font-bold">{item.title}</h3>
                  {item.sender_note && (
                    <p className="border border-[#5C4033]/40 bg-[#FFFDF9] rpg-surface p-3 text-xs">
                      <strong>Catatan Teman:</strong> {item.sender_note}
                    </p>
                  )}
                  {item.youtube_url && (
                    <div>
                      <a
                        href={item.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pixel-btn inline-flex min-h-[42px] items-center gap-1.5 bg-[#3A7D44] px-3.5 py-2 text-xs font-bold text-[#FFFDF9]"
                      >
                        <PlayCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>Buka Tautan Video</span>
                      </a>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        )}
      </PixelCard>

      {/* Modal Kirim Materi ke Teman */}
      <PixelModal
        open={Boolean(giftItem)}
        onClose={() => setGiftItem(null)}
        title="KIRIM MATERI KE TEMAN BELAJAR"
        footer={
          <>
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setGiftItem(null)}
            >
              BATAL
            </PixelButton>
            <PixelButton
              type="submit"
              form="gift-materi-form"
              variant="moss"
              size="sm"
              loading={sendingGift}
            >
              KIRIM MATERI
            </PixelButton>
          </>
        }
      >
        {giftItem && (
          <form id="gift-materi-form" onSubmit={handleSendGift} className="space-y-3 text-xs">
            <p>
              Bagikan <strong>{giftItem.title}</strong> ({giftItem.topicGroup}) ke
              teman di The Burrow:
            </p>
            <div>
              <label className="mb-1 block font-bold">Pilih Teman:</label>
              <select
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                className="pixel-input min-h-[42px] w-full px-3 py-2 text-sm sm:text-xs"
              >
                {friends.map((f) => (
                  <option key={f.friend_id} value={f.friend_id}>
                    {f.display_name} ({f.capybara_name})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-bold">Pesan Singkat:</label>
              <input
                type="text"
                value={senderNote}
                onChange={(e) => setSenderNote(e.target.value)}
                placeholder="Semangat belajar topik P1 ini bareng-bareng!"
                className="pixel-input min-h-[42px] w-full px-3 py-2 text-sm sm:text-xs"
              />
            </div>
          </form>
        )}
      </PixelModal>
    </div>
  );
}
