"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { ALL_SUBMATERI } from "@/lib/curriculum-153";
import { awardUserRewards } from "@/lib/progression";
import { useToast } from "./ui/PixelUI";
import { PixelIcon } from "./ui/PixelIcons";
import type {
  AcceptedFriend,
  ChatMaterialAttachment,
  ChatMessageRow,
  QuestionSourceRow,
  UserProgression,
  UserSubmateriProgressRow,
} from "@/lib/types";

interface BurrowChatPanelProps {
  userId: string;
  senderName: string;
  progression: UserProgression;
  isInvisible: boolean;
  friends: AcceptedFriend[];
  onlineFriendIds: Set<string>;
  cabinMessages: ChatMessageRow[];
  privateMessages: ChatMessageRow[];
  sources: QuestionSourceRow[];
  submateriProgress: Record<string, UserSubmateriProgressRow>;
  schemaReady: boolean;
  onSendCabinBroadcast: (msg: ChatMessageRow) => void;
  onSendDmBroadcast: (msg: ChatMessageRow) => void;
  onCabinMessageAdded: (msg: ChatMessageRow) => void;
  onPrivateMessageAdded: (msg: ChatMessageRow) => void;
}

const CABIN_RETENTION_MS = 48 * 60 * 60 * 1000;

function getChatDayKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "unknown";
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function formatChatDayLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const yest = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yestKey = `${yest.getFullYear()}-${yest.getMonth() + 1}-${yest.getDate()}`;
  const key = getChatDayKey(iso);
  if (key === todayKey) return "Hari Ini";
  if (key === yestKey) return "Kemarin";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function BurrowChatPanel({
  userId,
  senderName,
  progression,
  isInvisible,
  friends,
  onlineFriendIds,
  cabinMessages,
  privateMessages,
  sources,
  submateriProgress,
  schemaReady,
  onSendCabinBroadcast,
  onSendDmBroadcast,
  onCabinMessageAdded,
  onPrivateMessageAdded,
}: BurrowChatPanelProps) {
  const { pushToast } = useToast();
  const [activeTab, setActiveTab] = useState<"cabin" | "dm">("cabin");
  const [selectedFriendId, setSelectedFriendId] = useState<string>(
    friends[0]?.friend_id ?? ""
  );
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  // Attach Materi picker state
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerKind, setPickerKind] = useState<"submateri" | "source">("submateri");
  const [pickerSearch, setPickerSearch] = useState("");
  const [pendingAttachment, setPendingAttachment] =
    useState<ChatMaterialAttachment | null>(null);
  const [savedCardIds, setSavedCardIds] = useState<Record<string, boolean>>({});
  const [savingCardId, setSavingCardId] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedFriendId && friends.length > 0) {
      setSelectedFriendId(friends[0].friend_id);
    }
  }, [friends, selectedFriendId]);

  const selectedFriend = useMemo(
    () => friends.find((f) => f.friend_id === selectedFriendId) ?? null,
    [friends, selectedFriendId]
  );

  const activeDmMessages = useMemo(() => {
    if (!selectedFriendId) return [];
    return privateMessages.filter(
      (m) =>
        (m.sender_id === userId && m.recipient_id === selectedFriendId) ||
        (m.sender_id === selectedFriendId && m.recipient_id === userId)
    );
  }, [privateMessages, selectedFriendId, userId]);

  const recentCabinMessages = useMemo(() => {
    const cutoff = Date.now() - CABIN_RETENTION_MS;
    return cabinMessages.filter((m) => {
      const ts = Date.parse(m.created_at);
      return Number.isNaN(ts) || ts >= cutoff;
    });
  }, [cabinMessages]);

  const displayedMessages =
    activeTab === "cabin" ? recentCabinMessages : activeDmMessages;

  // Auto-scroll to latest message when switching tabs or receiving messages
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [displayedMessages.length, activeTab, selectedFriendId]);

  const filteredSubmateri = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const list = q
      ? ALL_SUBMATERI.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.chapterTitle.toLowerCase().includes(q) ||
            s.playlistName.toLowerCase().includes(q)
        )
      : ALL_SUBMATERI;
    return list.slice(0, 18);
  }, [pickerSearch]);

  const filteredSources = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return q
      ? sources.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            s.subtest.toLowerCase().includes(q)
        )
      : sources;
  }, [sources, pickerSearch]);

  function handleSelectSubmateri(subId: string) {
    const item = ALL_SUBMATERI.find((s) => s.id === subId);
    if (!item) return;
    const prog = submateriProgress[subId];
    setPendingAttachment({
      kind: "submateri",
      refId: item.id,
      title: item.title,
      subtestOrPlaylist: `${item.playlistName} • ${item.chapterTitle}`,
      summary:
        prog?.personal_note?.trim() ||
        `Submateri ${item.chapterTitle} (${item.playlistName})`,
      youtubeUrl:
        prog?.custom_youtube_url?.trim() || item.youtubeSearchUrl,
      note: prog?.personal_note?.trim() || undefined,
    });
    setPickerOpen(false);
  }

  function handleSelectSource(src: QuestionSourceRow) {
    setPendingAttachment({
      kind: "source",
      refId: src.id,
      title: src.title,
      subtestOrPlaylist: `${src.subtest} • ${src.source_type.toUpperCase()}`,
      summary:
        src.raw_text.trim().slice(0, 220) ||
        `Uploaded ${src.source_type} study source`,
      youtubeUrl: null,
    });
    setPickerOpen(false);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const cleanText = text.trim().slice(0, 280);
    if (!cleanText && !pendingAttachment) return;
    if (activeTab === "cabin" && isInvisible) return;
    if (activeTab === "dm" && !selectedFriendId) {
      pushToast("Pilih teman dulu untuk Private DM.", "info");
      return;
    }

    setSending(true);
    const attachmentToSend = pendingAttachment;
    const optimisticId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();

    const optimisticMsg: ChatMessageRow = {
      id: optimisticId,
      sender_id: userId,
      recipient_id: activeTab === "dm" ? selectedFriendId : undefined,
      sender_name: senderName,
      text: cleanText || (attachmentToSend ? `Berbagi materi: ${attachmentToSend.title}` : ""),
      attachment: attachmentToSend,
      is_read: false,
      created_at: nowIso,
    };

    setText("");
    setPendingAttachment(null);

    try {
      const supabase = createSupabaseBrowserClient();
      let finalMsg = optimisticMsg;

      if (schemaReady) {
        if (activeTab === "cabin") {
          const { data, error } = await supabase
            .from("cabin_messages")
            .insert({
              sender_id: userId,
              sender_name: senderName,
              text: optimisticMsg.text,
              attachment: attachmentToSend,
            })
            .select()
            .single();
          if (!error && data) {
            finalMsg = data as ChatMessageRow;
          }
        } else {
          const { data, error } = await supabase
            .from("private_messages")
            .insert({
              sender_id: userId,
              recipient_id: selectedFriendId,
              sender_name: senderName,
              text: optimisticMsg.text,
              attachment: attachmentToSend,
            })
            .select()
            .single();
          if (error) {
            pushToast(`Gagal kirim DM: ${error.message}`, "error");
            setSending(false);
            return;
          }
          if (data) {
            finalMsg = data as ChatMessageRow;
          }
        }
      }

      if (activeTab === "cabin") {
        onCabinMessageAdded(finalMsg);
        onSendCabinBroadcast(finalMsg);
      } else {
        onPrivateMessageAdded(finalMsg);
        onSendDmBroadcast(finalMsg);
      }

      // Award +15 XP when sharing a material card via chat
      if (attachmentToSend) {
        const reward = await awardUserRewards(supabase, userId, 15, 0);
        if (reward.data) {
          pushToast("Materi terkirim via chat! +15 XP", "success");
        }
      }
    } catch {
      if (activeTab === "cabin") {
        onCabinMessageAdded(optimisticMsg);
        onSendCabinBroadcast(optimisticMsg);
      }
    } finally {
      setSending(false);
    }
  }

  async function handleSaveAttachment(
    msgId: string,
    attachment: ChatMaterialAttachment,
    fromName: string
  ) {
    setSavingCardId(msgId);
    try {
      const supabase = createSupabaseBrowserClient();
      if (attachment.kind === "submateri") {
        const matchedSub = ALL_SUBMATERI.find((s) => s.id === attachment.refId);
        const { error } = await supabase.from("user_submateri_progress").upsert(
          {
            user_id: userId,
            submateri_id: attachment.refId,
            playlist_id: matchedSub?.playlistId ?? "matematika-dasar",
            status: "cukup",
            personal_note: `[Dari ${fromName}] ${attachment.summary}`.slice(
              0,
              600
            ),
            custom_youtube_url: attachment.youtubeUrl || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,submateri_id" }
        );
        if (error) {
          pushToast(
            "Jalankan phase2_complete_migration.sql untuk menyimpan ke Library.",
            "error"
          );
          return;
        }
      } else {
        const subtestCode =
          attachment.subtestOrPlaylist.split("•")[0]?.trim() || "PU";
        const { error } = await supabase.from("question_sources").insert({
          user_id: userId,
          title: `${attachment.title} (dari ${fromName})`.slice(0, 120),
          subtest: subtestCode,
          source_type: "text",
          raw_text: attachment.summary,
        });
        if (error) {
          pushToast(
            "Jalankan phase2_complete_migration.sql untuk menyimpan ke Gallery.",
            "error"
          );
          return;
        }
      }

      setSavedCardIds((prev) => ({ ...prev, [msgId]: true }));
      pushToast("Materi disimpan ke Library kamu!", "success");
    } finally {
      setSavingCardId(null);
    }
  }

  return (
    <section className="pixel-box overflow-hidden bg-[#faf3e6]">
      {/* Cozy Chat Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-3 border-[#3b261c] bg-[#3b261c] px-3.5 py-2 text-[#fffdf9]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("cabin")}
            className={`pixel-btn inline-flex items-center gap-1.5 px-2.5 py-1 font-pixel text-[8px] cursor-pointer ${
              activeTab === "cabin"
                ? "bg-[#ffd166] text-[#2a1810]"
                : "bg-[#523424] text-[#faf3e6] hover:bg-[#66412d]"
            }`}
          >
            <PixelIcon name="speech" className="h-3.5 w-3.5" />
            <span>CABIN CHAT ({cabinMessages.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("dm")}
            className={`pixel-btn inline-flex items-center gap-1.5 px-2.5 py-1 font-pixel text-[8px] cursor-pointer ${
              activeTab === "dm"
                ? "bg-[#ffd166] text-[#2a1810]"
                : "bg-[#523424] text-[#faf3e6] hover:bg-[#66412d]"
            }`}
          >
            <PixelIcon name="inbox" className="h-3.5 w-3.5" />
            <span>PRIVATE DM ({friends.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#e6d5bc]">
          {activeTab === "cabin" && schemaReady && (
            <span className="border border-[#8c583a]/70 bg-[#261710] px-2 py-0.5 text-[10px] text-[#e6d5bc]">
              Riwayat 48 jam (auto-reset)
            </span>
          )}
          {!schemaReady && (
            <span className="border border-[#ffd166] bg-[#261710] px-2 py-0.5 text-[10px] text-[#ffd166]">
              Live-only (run phase2_complete_migration.sql for history)
            </span>
          )}
          {activeTab === "dm" && friends.length > 0 && (
            <select
              aria-label="Pilih teman Private DM"
              value={selectedFriendId}
              onChange={(e) => setSelectedFriendId(e.target.value)}
              className="border-2 border-[#8c583a] bg-[#FFFDF9] px-2 py-1 text-xs font-semibold text-[#3B261C]"
            >
              {friends.map((f) => {
                const isOnline = onlineFriendIds.has(f.friend_id);
                return (
                  <option key={f.friend_id} value={f.friend_id}>
                    {f.display_name} ({f.capybara_name})
                    {isOnline ? " - Online" : ""}
                  </option>
                );
              })}
            </select>
          )}
        </div>
      </div>

      {/* Scrollable Persistent Message History */}
      <div className="max-h-72 overflow-y-auto bg-[#fffdf9] p-3 space-y-2.5">
        {activeTab === "cabin" && isInvisible ? (
          <div className="flex items-center gap-2 border-2 border-[#eadcc2] bg-[#faf3e6] p-3 text-xs text-[#6e4e37]">
            <PixelIcon name="eyeOff" className="h-4 w-4 shrink-0" />
            <span>
              Invisible Mode aktif. Matikan di Friends &amp; Code untuk ikut
              Cabin Chat, atau buka tab Private DM.
            </span>
          </div>
        ) : activeTab === "dm" && friends.length === 0 ? (
          <div className="border-2 border-[#eadcc2] bg-[#faf3e6] p-3 text-xs text-[#6e4e37]">
            Belum ada teman. Tambahkan teman pakai Friend Code di tombol{" "}
            <strong>Friends &amp; Code</strong> di atas untuk mulai Private DM.
          </div>
        ) : displayedMessages.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#8c583a]">
            {activeTab === "cabin"
              ? "Belum ada pesan di Cabin Chat. Sapa teman atau lampirkan materi!"
              : `Belum ada DM dengan ${selectedFriend?.display_name ?? "teman"}. Mulai obrolan belajar!`}
          </p>
        ) : (
          displayedMessages.map((msg, idx) => {
            const isMine = msg.sender_id === userId;
            const prevMsg = idx > 0 ? displayedMessages[idx - 1] : null;
            const showDayDivider =
              !prevMsg || getChatDayKey(prevMsg.created_at) !== getChatDayKey(msg.created_at);
            const dayLabel = showDayDivider ? formatChatDayLabel(msg.created_at) : "";
            const timeLabel = new Date(msg.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });
            const isSaved = Boolean(savedCardIds[msg.id]);

            return (
              <React.Fragment key={msg.id}>
                {showDayDivider && dayLabel && (
                  <div className="flex justify-center py-0.5">
                    <span
                      suppressHydrationWarning
                      className="border border-[#5C4033]/30 bg-[#FAF3E6] px-2.5 py-0.5 text-[10px] font-bold text-[#6e4e37]"
                    >
                      {dayLabel}
                    </span>
                  </div>
                )}
                <div
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                <div
                  className={`max-w-[85%] border-2 border-[#3b261c] px-3 py-2 text-xs shadow-[0_2px_0_0_#3b261c] ${
                    isMine
                      ? "bg-[#f6e7c8] text-[#3b261c]"
                      : "bg-[#faf3e6] text-[#3b261c]"
                  }`}
                >
                  <div className="mb-0.5 flex items-center justify-between gap-3 text-[10px]">
                    <span className="font-bold text-[#3b261c]">
                      {isMine ? "Kamu" : msg.sender_name}
                    </span>
                    <span className="text-[#8c583a]" suppressHydrationWarning>{timeLabel}</span>
                  </div>
                  {msg.text && (
                    <p className="whitespace-pre-wrap break-words leading-relaxed">
                      {msg.text}
                    </p>
                  )}

                  {/* Clickable Study Material Card Attachment */}
                  {msg.attachment && (
                    <div className="mt-2 border-2 border-[#3b261c] bg-[#fffdf9] p-2.5 text-[#3b261c]">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="border border-[#3b261c] bg-[#ffd166] px-1.5 py-0.5 font-pixel text-[7px] text-[#2a1810]">
                          {msg.attachment.kind === "submateri"
                            ? "SUBMATERI"
                            : "UPLOADED SOURCE"}
                        </span>
                        <span className="text-[10px] font-semibold text-[#8c583a]">
                          {msg.attachment.subtestOrPlaylist}
                        </span>
                      </div>
                      <p className="mt-1 font-bold text-[#2a1810]">
                        {msg.attachment.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[#6e4e37]">
                        {msg.attachment.summary}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {!isMine && (
                          <button
                            type="button"
                            disabled={isSaved || savingCardId === msg.id}
                            onClick={() =>
                              handleSaveAttachment(
                                msg.id,
                                msg.attachment!,
                                msg.sender_name
                              )
                            }
                            className="pixel-btn inline-flex items-center gap-1 bg-[#4e8b57] px-2 py-1 font-pixel text-[7px] text-[#fffdf9] disabled:opacity-60 cursor-pointer"
                          >
                            <PixelIcon name="bookmark" className="h-3 w-3" />
                            <span>
                              {isSaved
                                ? "SAVED"
                                : savingCardId === msg.id
                                  ? "SAVING..."
                                  : "SAVE TO MY LIBRARY"}
                            </span>
                          </button>
                        )}
                        {msg.attachment.youtubeUrl && (
                          <a
                            href={msg.attachment.youtubeUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="pixel-btn inline-flex items-center gap-1 bg-[#faf3e6] px-2 py-1 font-pixel text-[7px] text-[#3b261c]"
                          >
                            <PixelIcon name="play" className="h-3 w-3" />
                            <span>YOUTUBE</span>
                          </a>
                        )}
                        <Link
                          href={
                            msg.attachment.kind === "submateri"
                              ? "/materials"
                              : "/question-bank"
                          }
                          className="pixel-btn inline-flex items-center gap-1 bg-[#faf3e6] px-2 py-1 font-pixel text-[7px] text-[#3b261c]"
                        >
                          <PixelIcon name="books" className="h-3 w-3" />
                          <span>OPEN</span>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      {/* Attach Materi Picker Drawer */}
      {pickerOpen && (
        <div className="border-t-2 border-[#3b261c] bg-[#f6ecd8] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPickerKind("submateri")}
                className={`pixel-btn px-2 py-1 font-pixel text-[8px] cursor-pointer ${
                  pickerKind === "submateri"
                    ? "bg-[#3b261c] text-[#ffd166]"
                    : "bg-[#fffdf9] text-[#3b261c]"
                }`}
              >
                153 SUBMATERI
              </button>
              <button
                type="button"
                onClick={() => setPickerKind("source")}
                className={`pixel-btn px-2 py-1 font-pixel text-[8px] cursor-pointer ${
                  pickerKind === "source"
                    ? "bg-[#3b261c] text-[#ffd166]"
                    : "bg-[#fffdf9] text-[#3b261c]"
                }`}
              >
                MY SOURCES ({sources.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPickerOpen(false)}
              className="font-pixel text-[8px] text-[#3b261c] cursor-pointer"
            >
              CLOSE X
            </button>
          </div>

          <input
            type="text"
            value={pickerSearch}
            onChange={(e) => setPickerSearch(e.target.value)}
            placeholder={
              pickerKind === "submateri"
                ? "Cari submateri (mis. Pythagoras, PUEBI, Tenses)..."
                : "Cari source dari Question Bank Gallery..."
            }
            className="pixel-input mb-2 w-full bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
          />

          <div className="max-h-36 overflow-y-auto space-y-1">
            {pickerKind === "submateri" ? (
              filteredSubmateri.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleSelectSubmateri(sub.id)}
                  className="flex w-full items-center justify-between gap-2 border border-[#3b261c] bg-[#fffdf9] px-2.5 py-1.5 text-left text-xs text-[#3b261c] hover:bg-[#ffd166]/35 cursor-pointer"
                >
                  <span className="truncate font-semibold">{sub.title}</span>
                  <span className="shrink-0 text-[10px] text-[#8c583a]">
                    {sub.playlistName}
                  </span>
                </button>
              ))
            ) : filteredSources.length === 0 ? (
              <p className="py-2 text-xs text-[#6e4e37]">
                Belum ada uploaded source. Buat dulu di Question Bank.
              </p>
            ) : (
              filteredSources.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => handleSelectSource(src)}
                  className="flex w-full items-center justify-between gap-2 border border-[#3b261c] bg-[#fffdf9] px-2.5 py-1.5 text-left text-xs text-[#3b261c] hover:bg-[#ffd166]/35 cursor-pointer"
                >
                  <span className="truncate font-semibold">{src.title}</span>
                  <span className="shrink-0 text-[10px] text-[#8c583a]">
                    {src.subtest} • {src.source_type.toUpperCase()}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* Pending Attachment Preview Chip */}
      {pendingAttachment && (
        <div className="flex items-center justify-between gap-2 border-t-2 border-[#3b261c] bg-[#ffd166]/30 px-3 py-1.5 text-xs text-[#3b261c]">
          <div className="flex items-center gap-2 min-w-0">
            <PixelIcon name="paperclip" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate font-semibold">
              Terlampir: {pendingAttachment.title} (+15 XP saat dikirim)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPendingAttachment(null)}
            className="shrink-0 font-pixel text-[8px] text-[#a33327] cursor-pointer"
          >
            REMOVE
          </button>
        </div>
      )}

      {/* Chat Composer */}
      {!(activeTab === "cabin" && isInvisible) && (
        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t-2 border-[#3b261c] bg-[#faf3e6] px-3 py-2"
        >
          <button
            type="button"
            onClick={() => setPickerOpen((prev) => !prev)}
            title="Attach Materi (Submateri atau Uploaded Source)"
            className={`pixel-btn inline-flex items-center gap-1 px-2.5 py-1.5 font-pixel text-[8px] cursor-pointer ${
              pickerOpen || pendingAttachment
                ? "bg-[#ffd166] text-[#2a1810]"
                : "bg-[#fffdf9] text-[#3b261c] hover:bg-[#f4e6cc]"
            }`}
          >
            <PixelIcon name="paperclip" className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ATTACH MATERI</span>
          </button>

          <label htmlFor="burrow-chat-composer" className="sr-only">
            Chat message
          </label>
          <input
            id="burrow-chat-composer"
            type="text"
            maxLength={280}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              activeTab === "cabin"
                ? "Tulis pesan ke Cabin Chat..."
                : selectedFriend
                  ? `DM ke ${selectedFriend.display_name}...`
                  : "Pilih teman dulu..."
            }
            disabled={activeTab === "dm" && !selectedFriend}
            className="pixel-input min-w-0 flex-1 bg-[#FFFDF9] px-2.5 py-1.5 text-xs text-[#3B261C] placeholder:text-[#8C583A]/60"
          />

          <button
            type="submit"
            disabled={
              sending ||
              (!text.trim() && !pendingAttachment) ||
              (activeTab === "dm" && !selectedFriend)
            }
            className="pixel-btn inline-flex items-center gap-1.5 bg-[#4e8b57] px-3 py-1.5 font-pixel text-[9px] text-[#fffdf9] disabled:opacity-50 cursor-pointer"
          >
            <PixelIcon name="send" className="h-3.5 w-3.5" />
            <span>{sending ? "..." : "SEND"}</span>
          </button>
        </form>
      )}
    </section>
  );
}
