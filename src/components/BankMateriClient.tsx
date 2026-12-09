"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { awardUserRewards } from "@/lib/progression";
import {
  ALL_SUBMATERI,
  CURRICULUM_PLAYLISTS,
  UNDERSTANDING_META,
  UNDERSTANDING_ORDER,
  type PlaylistId,
  type SubmateriItem,
} from "@/lib/curriculum-153";
import type {
  AcceptedFriend,
  SharedMaterialRow,
  UnderstandingLevel,
  UserSubmateriProgressRow,
} from "@/lib/types";
import { PixelIcon } from "./ui/PixelIcons";
import {
  PixelBadge,
  PixelButton,
  PixelCard,
  PixelModal,
  PixelProgressBar,
  useToast,
} from "./ui/PixelUI";

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function BankMateriClient({
  userId,
  senderDisplayName,
  friends,
  initialProgress,
  initialSharedMaterials,
  schemaReady,
  initialPlaylist,
  initialTab,
}: {
  userId: string;
  senderDisplayName: string;
  friends: AcceptedFriend[];
  initialProgress: UserSubmateriProgressRow[];
  initialSharedMaterials: SharedMaterialRow[];
  schemaReady: boolean;
  initialPlaylist?: string;
  initialTab?: "curriculum" | "shared";
}) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [activeTab, setActiveTab] = useState<"curriculum" | "shared">(
    initialTab === "shared" ? "shared" : "curriculum"
  );
  const [selectedPlaylist, setSelectedPlaylist] = useState<PlaylistId>(
    CURRICULUM_PLAYLISTS.some((p) => p.id === initialPlaylist)
      ? (initialPlaylist as PlaylistId)
      : "matematika-dasar"
  );
  const [statusFilter, setStatusFilter] = useState<UnderstandingLevel | "ALL">(
    "ALL"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [collapsedChapters, setCollapsedChapters] = useState<
    Record<string, boolean>
  >({});

  const [progressRows, setProgressRows] =
    useState<UserSubmateriProgressRow[]>(initialProgress);
  const [sharedMaterials, setSharedMaterials] = useState<SharedMaterialRow[]>(
    initialSharedMaterials
  );
  const [savingId, setSavingId] = useState<string | null>(null);

  // 4-Step Study Detail Modal state
  const [activeSubmateri, setActiveSubmateri] = useState<SubmateriItem | null>(
    null
  );
  const [modalStep, setModalStep] = useState<1 | 2 | 3 | 4>(1);
  const [draftYoutube, setDraftYoutube] = useState("");
  const [draftCorrect, setDraftCorrect] = useState(0);
  const [draftTotal, setDraftTotal] = useState(0);
  const [draftReviewDate, setDraftReviewDate] = useState("");
  const [draftNote, setDraftNote] = useState("");

  // Send-to-Friend Modal inside Bank Materi
  const [giftItem, setGiftItem] = useState<SubmateriItem | null>(null);
  const [recipientId, setRecipientId] = useState<string>(
    friends[0]?.friend_id ?? ""
  );
  const [senderNote, setSenderNote] = useState("");
  const [sendingGift, setSendingGift] = useState(false);

  const progressMap = useMemo(() => {
    const map = new Map<string, UserSubmateriProgressRow>();
    for (const row of progressRows) {
      map.set(row.submateri_id, row);
    }
    return map;
  }, [progressRows]);

  const currentPlaylistObj = useMemo(
    () =>
      CURRICULUM_PLAYLISTS.find((p) => p.id === selectedPlaylist) ??
      CURRICULUM_PLAYLISTS[0],
    [selectedPlaylist]
  );

  const submateriByChapter = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentPlaylistObj.chapters.map((chapter) => {
      const items = ALL_SUBMATERI.filter((item) => {
        if (item.chapterId !== chapter.id) return false;
        const st = progressMap.get(item.id)?.status ?? "belum";
        if (statusFilter !== "ALL" && st !== statusFilter) return false;
        if (q && !item.title.toLowerCase().includes(q) && !chapter.title.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
      const allChapterItems = ALL_SUBMATERI.filter(
        (item) => item.chapterId === chapter.id
      );
      const masteredCount = allChapterItems.filter((item) => {
        const st = progressMap.get(item.id)?.status;
        return st === "paham" || st === "cukup";
      }).length;
      return { chapter, items, allChapterItems, masteredCount };
    });
  }, [currentPlaylistObj, progressMap, statusFilter, searchQuery]);

  const playlistStats = useMemo(() => {
    const allInPlaylist = ALL_SUBMATERI.filter(
      (i) => i.playlistId === selectedPlaylist
    );
    const pahamCount = allInPlaylist.filter(
      (i) => progressMap.get(i.id)?.status === "paham"
    ).length;
    const cukupCount = allInPlaylist.filter(
      (i) => progressMap.get(i.id)?.status === "cukup"
    ).length;
    return {
      total: allInPlaylist.length,
      mastered: pahamCount + cukupCount,
      pahamCount,
    };
  }, [selectedPlaylist, progressMap]);

  const unreadSharedCount = sharedMaterials.filter((m) => !m.is_read).length;

  function openDetailModal(item: SubmateriItem) {
    const row = progressMap.get(item.id);
    setActiveSubmateri(item);
    setModalStep(1);
    setDraftYoutube(row?.custom_youtube_url ?? "");
    setDraftCorrect(row?.practice_correct ?? 0);
    setDraftTotal(row?.practice_total ?? 0);
    setDraftReviewDate(row?.next_review_date ?? "");
    setDraftNote(row?.personal_note ?? "");
  }

  async function upsertSubmateri(
    item: SubmateriItem,
    patch: Partial<UserSubmateriProgressRow>,
    awardIfNewlyPaham = true
  ) {
    if (!schemaReady) {
      pushToast(
        "Run supabase/phase2_complete_migration.sql in Supabase SQL Editor first.",
        "error"
      );
      return;
    }

    setSavingId(item.id);
    try {
      const supabase = createSupabaseBrowserClient();
      const prev = progressMap.get(item.id);
      const nextStatus = patch.status ?? prev?.status ?? "belum";

      const { data, error } = await supabase
        .from("user_submateri_progress")
        .upsert(
          {
            user_id: userId,
            submateri_id: item.id,
            playlist_id: item.playlistId,
            status: nextStatus,
            custom_youtube_url:
              patch.custom_youtube_url !== undefined
                ? patch.custom_youtube_url
                : (prev?.custom_youtube_url ?? null),
            practice_correct:
              patch.practice_correct ?? prev?.practice_correct ?? 0,
            practice_total: patch.practice_total ?? prev?.practice_total ?? 0,
            next_review_date:
              patch.next_review_date !== undefined
                ? patch.next_review_date
                : (prev?.next_review_date ?? null),
            personal_note: patch.personal_note ?? prev?.personal_note ?? "",
          },
          { onConflict: "user_id,submateri_id" }
        )
        .select(
          "id, user_id, submateri_id, playlist_id, status, custom_youtube_url, practice_correct, practice_total, next_review_date, personal_note, updated_at"
        )
        .single<UserSubmateriProgressRow>();

      if (error || !data) {
        pushToast(error?.message ?? "Failed to save submateri progress.", "error");
        return;
      }

      setProgressRows((rows) => {
        const idx = rows.findIndex((r) => r.submateri_id === data.submateri_id);
        if (idx >= 0) {
          const copy = [...rows];
          copy[idx] = data;
          return copy;
        }
        return [data, ...rows];
      });

      if (awardIfNewlyPaham && nextStatus === "paham" && prev?.status !== "paham") {
        const res = await awardUserRewards(supabase, userId, 25, 10);
        pushToast(
          res.data?.leveledUp
            ? `Paham Banget! +25 XP & +10 Coins · LEVEL UP Lv.${res.data.level}`
            : "Paham Banget! +25 XP & +10 Coins",
          "success"
        );
        router.refresh();
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleBulkChapterStatus(
    items: SubmateriItem[],
    status: UnderstandingLevel
  ) {
    if (!schemaReady) {
      pushToast(
        "Run supabase/phase2_complete_migration.sql in Supabase SQL Editor first.",
        "error"
      );
      return;
    }

    setSavingId(items[0]?.chapterId ?? "bulk");
    try {
      const supabase = createSupabaseBrowserClient();
      const payload = items.map((item) => {
        const prev = progressMap.get(item.id);
        return {
          user_id: userId,
          submateri_id: item.id,
          playlist_id: item.playlistId,
          status,
          custom_youtube_url: prev?.custom_youtube_url ?? null,
          practice_correct: prev?.practice_correct ?? 0,
          practice_total: prev?.practice_total ?? 0,
          next_review_date: prev?.next_review_date ?? null,
          personal_note: prev?.personal_note ?? "",
        };
      });

      const { data, error } = await supabase
        .from("user_submateri_progress")
        .upsert(payload, { onConflict: "user_id,submateri_id" })
        .select(
          "id, user_id, submateri_id, playlist_id, status, custom_youtube_url, practice_correct, practice_total, next_review_date, personal_note, updated_at"
        );

      if (error || !data) {
        pushToast(error?.message ?? "Bulk update failed.", "error");
        return;
      }

      const updatedRows = data as UserSubmateriProgressRow[];
      setProgressRows((prev) => {
        const map = new Map(prev.map((r) => [r.submateri_id, r]));
        for (const row of updatedRows) {
          map.set(row.submateri_id, row);
        }
        return Array.from(map.values());
      });

      pushToast(
        `Updated ${updatedRows.length} submateri to ${UNDERSTANDING_META[status].label}.`,
        "success"
      );
    } finally {
      setSavingId(null);
    }
  }

  async function handleSendGift(e: React.FormEvent) {
    e.preventDefault();
    if (!giftItem || !recipientId) return;

    setSendingGift(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const row = progressMap.get(giftItem.id);
      const { error } = await supabase
        .from("shared_materials")
        .insert({
          sender_id: userId,
          recipient_id: recipientId,
          sender_name: senderDisplayName,
          subtest: giftItem.playlistName,
          title: giftItem.title,
          summary: `${giftItem.playlistName} · ${giftItem.chapterTitle}`,
          youtube_url: row?.custom_youtube_url || giftItem.youtubeSearchUrl,
          sender_note: senderNote.trim().slice(0, 240),
        })
        .select("id")
        .single();

      if (error) {
        pushToast(error.message, "error");
        return;
      }

      await awardUserRewards(supabase, userId, 15, 0);
      pushToast(`Sent "${giftItem.title}" to friend! (+15 XP)`, "success");
      setGiftItem(null);
      setSenderNote("");
      router.refresh();
    } finally {
      setSendingGift(false);
    }
  }

  async function handleOpenSharedTab() {
    setActiveTab("shared");
    const unreadIds = sharedMaterials.filter((m) => !m.is_read).map((m) => m.id);
    if (unreadIds.length === 0) return;

    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("shared_materials")
      .update({ is_read: true })
      .in("id", unreadIds)
      .eq("recipient_id", userId)
      .select("id");

    if (!error) {
      setSharedMaterials((prev) => prev.map((m) => ({ ...m, is_read: true })));
      router.refresh();
    }
  }

  async function handleSaveSharedItem(item: SharedMaterialRow) {
    const matchedSub = ALL_SUBMATERI.find(
      (s) => s.title.toLowerCase() === item.title.toLowerCase()
    );
    if (matchedSub) {
      await upsertSubmateri(
        matchedSub,
        {
          custom_youtube_url: item.youtube_url,
          personal_note: item.sender_note
            ? `From ${item.sender_name}: ${item.sender_note}`
            : `Saved from ${item.sender_name}`,
          status:
            progressMap.get(matchedSub.id)?.status === "paham"
              ? "paham"
              : "cukup",
        },
        false
      );
      pushToast(`Saved "${item.title}" note & link to your curriculum.`, "success");
      return;
    }

    // Fallback: save to user_materials if custom uploaded title
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase
      .from("user_materials")
      .upsert(
        {
          user_id: userId,
          topic_key: `shared-${item.id}`,
          subtest: item.subtest,
          title: item.title,
          summary: item.summary,
          youtube_url: item.youtube_url,
          personal_note: item.sender_note,
          bookmarked: true,
          source_friend_name: item.sender_name,
        },
        { onConflict: "user_id,topic_key" }
      )
      .select("id")
      .single();

    if (error) {
      pushToast(error.message, "error");
    } else {
      pushToast(`Saved "${item.title}" to your library.`, "success");
    }
  }

  return (
    <div className="space-y-5">
      {!schemaReady && (
        <div
          role="status"
          className="border-3 border-[#8c583a] bg-[#fef3c7] p-3.5 text-xs text-[#3b261c]"
        >
          <p className="font-pixel text-[10px] text-[#8c583a]">
            [SETUP NEEDED] RUN PHASE 2 COMPLETE MIGRATION
          </p>
          <p className="mt-1">
            Run{" "}
            <code className="font-mono font-bold">
              supabase/phase2_complete_migration.sql
            </code>{" "}
            in Supabase SQL Editor to persist 153-submateri progress and 4-step
            study notes.
          </p>
        </div>
      )}

      <PixelCard
        title="BANK MATERI — 153 SUBMATERI UTBK"
        subtitle="4 Core Playlists · 4 Understanding Levels · 4-Step Study Detail Modal."
        badge={
          <div className="flex gap-2">
            <PixelButton
              type="button"
              size="sm"
              variant={activeTab === "curriculum" ? "primary" : "secondary"}
              onClick={() => setActiveTab("curriculum")}
            >
              <PixelIcon name="books" className="h-3.5 w-3.5" />
              <span>153 CURRICULUM</span>
            </PixelButton>
            <PixelButton
              type="button"
              size="sm"
              variant={activeTab === "shared" ? "moss" : "secondary"}
              onClick={handleOpenSharedTab}
            >
              <PixelIcon name="inbox" className="h-3.5 w-3.5" />
              <span>
                SHARED ({unreadSharedCount > 0 ? `${unreadSharedCount} NEW` : sharedMaterials.length})
              </span>
            </PixelButton>
          </div>
        }
      >
        {activeTab === "curriculum" ? (
          <div className="space-y-4">
            {/* 4 Playlist Selector Tabs */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CURRICULUM_PLAYLISTS.map((pl) => {
                const count = ALL_SUBMATERI.filter(
                  (i) => i.playlistId === pl.id
                ).length;
                const active = selectedPlaylist === pl.id;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => setSelectedPlaylist(pl.id)}
                    className={`border-2 px-3 py-2 text-left transition-colors cursor-pointer ${
                      active
                        ? "border-[#3b261c] bg-[#3b261c] text-[#ffd166] shadow-[0_2px_0_0_#261710]"
                        : "border-[#8c583a] bg-[#faf3e6] text-[#2a1810] hover:bg-[#fffdf9]"
                    }`}
                  >
                    <p className="truncate text-xs font-bold">{pl.name}</p>
                    <p
                      className={`mt-0.5 font-pixel text-[8px] ${
                        active ? "text-[#faf3e6]" : "text-[#6e4e37]"
                      }`}
                    >
                      {count} SUBMATERI
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Playlist Progress Bar */}
            <div className="border-2 border-[#d4be98] bg-[#faf3e6] p-3">
              <PixelProgressBar
                value={playlistStats.mastered}
                max={playlistStats.total}
                label={`${currentPlaylistObj.name} Mastery (Cukup + Paham Banget)`}
                tone="moss"
              />
            </div>

            {/* Smooth Search & Understanding Filter */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Cari submateri di ${currentPlaylistObj.name}...`}
                className="pixel-input w-full max-w-md bg-[#FFFDF9] px-3 py-2 text-xs sm:text-sm text-[#3B261C] placeholder:text-[#8C583A]/60"
              />

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setStatusFilter("ALL")}
                  className={`border-2 px-2 py-1 font-pixel text-[8px] cursor-pointer ${
                    statusFilter === "ALL"
                      ? "border-[#3b261c] bg-[#3b261c] text-[#ffd166]"
                      : "border-[#8c583a] bg-[#faf3e6] text-[#3b261c]"
                  }`}
                >
                  ALL
                </button>
                {UNDERSTANDING_ORDER.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setStatusFilter(lvl)}
                    className={`border-2 px-2 py-1 font-pixel text-[8px] cursor-pointer ${
                      statusFilter === lvl
                        ? "border-[#3b261c] bg-[#d97724] text-[#fffdf9]"
                        : "border-[#8c583a] bg-[#faf3e6] text-[#3b261c]"
                    }`}
                  >
                    {UNDERSTANDING_META[lvl].shortLabel.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Collapsible Chapters (Bab) + Bulk Actions */}
            <div className="space-y-3">
              {submateriByChapter.map(
                ({ chapter, items, allChapterItems, masteredCount }) => {
                  const isCollapsed = Boolean(collapsedChapters[chapter.id]);
                  if (items.length === 0 && (searchQuery || statusFilter !== "ALL")) {
                    return null;
                  }

                  return (
                    <section
                      key={chapter.id}
                      className="border-3 border-[#3b261c] bg-[#faf3e6]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#d4be98] bg-[#f2e4c9] px-3.5 py-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsedChapters((prev) => ({
                              ...prev,
                              [chapter.id]: !prev[chapter.id],
                            }))
                          }
                          className="flex items-center gap-2 text-left cursor-pointer"
                        >
                          <span className="font-pixel text-[10px] text-[#3b261c]">
                            {isCollapsed ? "[+]" : "[-]"}
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-[#2a1810]">
                            {chapter.title}
                          </span>
                          <PixelBadge tone="amber">
                            {masteredCount}/{allChapterItems.length}
                          </PixelBadge>
                        </button>

                        {/* Bulk Actions per Chapter */}
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={savingId === chapter.id}
                            onClick={() =>
                              void handleBulkChapterStatus(
                                allChapterItems,
                                "cukup"
                              )
                            }
                            className="border border-[#8c583a] bg-[#fffdf9] px-2 py-0.5 text-[10px] font-bold text-[#3b261c] hover:bg-[#ffd166] cursor-pointer"
                          >
                            Bulk: Cukup
                          </button>
                          <button
                            type="button"
                            disabled={savingId === chapter.id}
                            onClick={() =>
                              void handleBulkChapterStatus(
                                allChapterItems,
                                "paham"
                              )
                            }
                            className="border border-[#2d6336] bg-[#c7e6cb] px-2 py-0.5 text-[10px] font-bold text-[#173a1d] hover:brightness-95 cursor-pointer"
                          >
                            Bulk: Paham
                          </button>
                          <button
                            type="button"
                            disabled={savingId === chapter.id}
                            onClick={() =>
                              void handleBulkChapterStatus(
                                allChapterItems,
                                "belum"
                              )
                            }
                            className="border border-[#8c583a] bg-[#faf3e6] px-2 py-0.5 text-[10px] font-bold text-[#6e4e37] hover:bg-[#fffdf9] cursor-pointer"
                          >
                            Reset
                          </button>
                        </div>
                      </div>

                      {!isCollapsed && (
                        <ul className="divide-y divide-[#e6d5b8]">
                          {items.map((item) => {
                            const row = progressMap.get(item.id);
                            const level: UnderstandingLevel =
                              row?.status ?? "belum";
                            const meta = UNDERSTANDING_META[level];
                            return (
                              <li
                                key={item.id}
                                className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-[#fffdf9]"
                              >
                                <button
                                  type="button"
                                  onClick={() => openDetailModal(item)}
                                  className="min-w-0 flex-1 text-left cursor-pointer"
                                >
                                  <p className="text-xs sm:text-sm font-semibold text-[#2a1810]">
                                    {item.title}
                                  </p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#6e4e37]">
                                    {row && row.practice_total > 0 && (
                                      <span>
                                        Latih:{" "}
                                        {Math.round(
                                          (row.practice_correct /
                                            row.practice_total) *
                                            100
                                        )}
                                        % ({row.practice_correct}/
                                        {row.practice_total})
                                      </span>
                                    )}
                                    {row?.next_review_date && (
                                      <span>Ulang: {row.next_review_date}</span>
                                    )}
                                    {row?.personal_note && (
                                      <span className="truncate max-w-[220px]">
                                        Note: {row.personal_note}
                                      </span>
                                    )}
                                  </div>
                                </button>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  <select
                                    aria-label={`Understanding level for ${item.title}`}
                                    value={level}
                                    disabled={savingId === item.id}
                                    onChange={(e) =>
                                      void upsertSubmateri(item, {
                                        status: e.target
                                          .value as UnderstandingLevel,
                                      })
                                    }
                                    className="pixel-input bg-[#FFFDF9] px-2 py-1 text-[11px] font-bold text-[#3B261C] cursor-pointer"
                                  >
                                    {UNDERSTANDING_ORDER.map((opt) => (
                                      <option key={opt} value={opt}>
                                        {UNDERSTANDING_META[opt].label}
                                      </option>
                                    ))}
                                  </select>

                                  <PixelBadge tone={meta.tone}>
                                    {meta.shortLabel.toUpperCase()}
                                  </PixelBadge>

                                  <PixelButton
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => openDetailModal(item)}
                                  >
                                    4-STEP
                                  </PixelButton>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>
                  );
                }
              )}
            </div>
          </div>
        ) : (
          /* SHARED BY FRIENDS TAB */
          <div className="space-y-3">
            {sharedMaterials.length === 0 ? (
              <p className="border-2 border-[#d4be98] bg-[#faf3e6] p-6 text-center text-xs text-[#6e4e37]">
                No shared study materials yet. Friends can send topics from Bank
                Materi or attach them directly inside Cabin Chat / Private DMs.
              </p>
            ) : (
              sharedMaterials.map((item) => (
                <article
                  key={item.id}
                  className="border-3 border-[#3b261c] bg-[#faf3e6] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap gap-1.5">
                        <PixelBadge tone="sky">
                          FROM {item.sender_name.toUpperCase()}
                        </PixelBadge>
                        <PixelBadge tone="amber">{item.subtest}</PixelBadge>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-[#2a1810]">
                        {item.title}
                      </h3>
                    </div>

                    <PixelButton
                      type="button"
                      variant="moss"
                      size="sm"
                      onClick={() => void handleSaveSharedItem(item)}
                    >
                      <PixelIcon name="bookmark" className="h-3.5 w-3.5" />
                      <span>SAVE TO MY LIBRARY</span>
                    </PixelButton>
                  </div>

                  {item.sender_note && (
                    <p className="mt-2 border-2 border-[#8c583a] bg-[#fffdf9] p-2.5 text-xs text-[#3b261c]">
                      <strong>Tip:</strong> {item.sender_note}
                    </p>
                  )}

                  {item.youtube_url && (
                    <div className="mt-2.5">
                      <a
                        href={item.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="pixel-btn inline-flex items-center gap-1.5 bg-[#fffdf9] px-3 py-1.5 text-xs font-bold text-[#3b261c]"
                      >
                        <PixelIcon name="play" className="h-3.5 w-3.5" />
                        <span>Open Video Link</span>
                      </a>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        )}
      </PixelCard>

      {/* ================================================================ */}
      {/* 4-STEP STUDY DETAIL MODAL (1 Pahami, 2 Latih, 3 Jelaskan, 4 Ulang) */}
      {/* ================================================================ */}
      <PixelModal
        open={Boolean(activeSubmateri)}
        onClose={() => setActiveSubmateri(null)}
        title={
          activeSubmateri
            ? `${activeSubmateri.playlistName.toUpperCase()} — 4-STEP STUDY`
            : "4-STEP STUDY"
        }
        footer={
          activeSubmateri && (
            <>
              <PixelButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  const target = activeSubmateri;
                  setActiveSubmateri(null);
                  setGiftItem(target);
                  setRecipientId(friends[0]?.friend_id ?? "");
                }}
              >
                <PixelIcon name="send" className="h-3.5 w-3.5" />
                <span>SEND TO FRIEND</span>
              </PixelButton>
              <PixelButton
                type="button"
                variant="moss"
                size="sm"
                loading={savingId === activeSubmateri.id}
                onClick={async () => {
                  await upsertSubmateri(activeSubmateri, {
                    custom_youtube_url: draftYoutube.trim() || null,
                    practice_correct: Math.max(0, Number(draftCorrect) || 0),
                    practice_total: Math.max(
                      Number(draftCorrect) || 0,
                      Number(draftTotal) || 0
                    ),
                    next_review_date: draftReviewDate || null,
                    personal_note: draftNote.trim(),
                  });
                  pushToast("4-Step study log saved!", "success");
                  setActiveSubmateri(null);
                }}
              >
                SAVE STUDY LOG
              </PixelButton>
            </>
          )
        }
      >
        {activeSubmateri && (
          <div className="space-y-4">
            <div>
              <p className="font-pixel text-[9px] text-[#8c583a]">
                {activeSubmateri.chapterTitle}
              </p>
              <p className="mt-1 text-sm font-bold text-[#2a1810]">
                {activeSubmateri.title}
              </p>
            </div>

            {/* 4 Step Tabs */}
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  { n: 1, label: "1. Pahami" },
                  { n: 2, label: "2. Latih" },
                  { n: 3, label: "3. Jelaskan" },
                  { n: 4, label: "4. Ulang" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.n}
                  type="button"
                  onClick={() => setModalStep(tab.n)}
                  className={`border-2 py-1.5 font-pixel text-[8px] cursor-pointer ${
                    modalStep === tab.n
                      ? "border-[#3b261c] bg-[#d97724] text-[#fffdf9]"
                      : "border-[#8c583a] bg-[#faf3e6] text-[#3b261c]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {modalStep === 1 && (
              <div className="space-y-3">
                <a
                  href={draftYoutube.trim() || activeSubmateri.youtubeSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pixel-btn inline-flex items-center gap-2 bg-[#fffdf9] px-3 py-2 text-xs font-bold text-[#3b261c]"
                >
                  <PixelIcon name="play" className="h-4 w-4" />
                  <span>
                    {draftYoutube.trim()
                      ? "Open Your Custom YouTube Link"
                      : "Search YouTube Lesson for This Topic"}
                  </span>
                </a>
                <div>
                  <label
                    htmlFor="custom-yt-url"
                    className="mb-1 block text-xs font-bold text-[#3b261c]"
                  >
                    Custom YouTube Video URL (Optional)
                  </label>
                  <input
                    id="custom-yt-url"
                    type="url"
                    value={draftYoutube}
                    onChange={(e) => setDraftYoutube(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="pixel-input w-full bg-[#FFFDF9] px-3 py-2 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
                  />
                </div>
              </div>
            )}

            {modalStep === 2 && (
              <div className="space-y-3">
                <p className="text-xs text-[#5c3a21]">
                  Log your practice accuracy for this submateri, or jump to
                  Question Bank to generate practice questions.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="draft-correct"
                      className="mb-1 block text-xs font-bold text-[#3b261c]"
                    >
                      Benar
                    </label>
                    <input
                      id="draft-correct"
                      type="number"
                      min={0}
                      value={draftCorrect}
                      onChange={(e) => setDraftCorrect(Number(e.target.value))}
                      className="pixel-input w-full bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#3B261C]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="draft-total"
                      className="mb-1 block text-xs font-bold text-[#3b261c]"
                    >
                      Total Soal
                    </label>
                    <input
                      id="draft-total"
                      type="number"
                      min={0}
                      value={draftTotal}
                      onChange={(e) => setDraftTotal(Number(e.target.value))}
                      className="pixel-input w-full bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#3B261C]"
                    />
                  </div>
                </div>
                <Link
                  href="/question-bank"
                  className="inline-block text-xs font-bold text-[#b85d14] underline"
                >
                  Open Question Bank & AI Generator
                </Link>
              </div>
            )}

            {modalStep === 3 && (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-[#5c3a21]">
                  Test deep understanding with the Feynman technique: explain{" "}
                  <strong>{activeSubmateri.title}</strong> in your own simple
                  words to your Capybara buddy.
                </p>
                <Link
                  href={`/feynman-tutor?topic=${encodeURIComponent(activeSubmateri.title)}`}
                >
                  <PixelButton type="button" variant="primary" size="sm">
                    <PixelIcon name="mic" className="h-3.5 w-3.5" />
                    <span>JUMP TO FEYNMAN AI TUTOR</span>
                  </PixelButton>
                </Link>
              </div>
            )}

            {modalStep === 4 && (
              <div className="space-y-3">
                <div>
                  <span className="mb-1.5 block text-xs font-bold text-[#3b261c]">
                    Reschedule Review (Spaced Repetition)
                  </span>
                  <div className="mb-2 flex gap-1.5">
                    {[1, 3, 7].map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setDraftReviewDate(addDaysIso(days))}
                        className="border-2 border-[#8c583a] bg-[#faf3e6] px-2.5 py-1 font-pixel text-[8px] text-[#3b261c] hover:bg-[#ffd166] cursor-pointer"
                      >
                        +{days} HARI
                      </button>
                    ))}
                  </div>
                  <input
                    type="date"
                    value={draftReviewDate}
                    onChange={(e) => setDraftReviewDate(e.target.value)}
                    className="pixel-input w-full bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#3B261C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="draft-note"
                    className="mb-1 block text-xs font-bold text-[#3b261c]"
                  >
                    Personal Study Notes
                  </label>
                  <textarea
                    id="draft-note"
                    rows={3}
                    value={draftNote}
                    onChange={(e) => setDraftNote(e.target.value)}
                    placeholder="Catat rumus kunci atau jebakan soal..."
                    className="pixel-input w-full bg-[#FFFDF9] px-3 py-2 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </PixelModal>

      {/* Send to Friend Modal (+15 XP) */}
      <PixelModal
        open={Boolean(giftItem)}
        onClose={() => setGiftItem(null)}
        title="SEND SUBMATERI TO FRIEND (+15 XP)"
        footer={
          <>
            <PixelButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={sendingGift}
              onClick={() => setGiftItem(null)}
            >
              CANCEL
            </PixelButton>
            <PixelButton
              type="submit"
              form="gift-submateri-form"
              variant="moss"
              size="sm"
              loading={sendingGift}
              disabled={friends.length === 0}
            >
              SEND (+15 XP)
            </PixelButton>
          </>
        }
      >
        {friends.length === 0 ? (
          <p className="text-xs text-[#5c3a21]">
            Add an accepted friend via Friend Code in The Burrow first.
          </p>
        ) : (
          <form
            id="gift-submateri-form"
            onSubmit={handleSendGift}
            className="space-y-3"
          >
            <p className="text-xs font-bold text-[#2a1810]">
              {giftItem?.title}
            </p>
            <div>
              <label
                htmlFor="gift-friend-select"
                className="mb-1 block text-xs font-bold text-[#3b261c]"
              >
                Recipient
              </label>
              <select
                id="gift-friend-select"
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                className="pixel-input w-full bg-[#FFFDF9] px-3 py-2 text-xs text-[#3B261C]"
              >
                {friends.map((f) => (
                  <option key={f.friend_id} value={f.friend_id}>
                    {f.display_name} ({f.capybara_name})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="gift-tip-note"
                className="mb-1 block text-xs font-bold text-[#3b261c]"
              >
                Personal Tip (Optional)
              </label>
              <textarea
                id="gift-tip-note"
                rows={3}
                maxLength={240}
                value={senderNote}
                onChange={(e) => setSenderNote(e.target.value)}
                placeholder="Tulis pesan semangat atau tips belajar..."
                className="pixel-input w-full bg-[#FFFDF9] px-3 py-2 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
              />
            </div>
          </form>
        )}
      </PixelModal>
    </div>
  );
}
