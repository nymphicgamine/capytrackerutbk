"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GUEST_ONLINE_FRIENDS } from "@/lib/guest";
import {
  BURROW_PRESENCE_CHANNEL,
  DEFAULT_CAPY_POS,
  STATUS_PRESETS,
  clampToWalkableFloor,
  filterOnlineAcceptedFriends,
  type PresenceRecord,
} from "@/lib/presence";
import {
  formatUtbkCountdown,
  type AcceptedFriend,
  type BurrowData,
  type ChatMessageRow,
  type FacingDirection,
  type OnlineFriendPresence,
  type QuestionSourceRow,
  type UserSubmateriProgressRow,
} from "@/lib/types";
import { IsometricCabinSvg } from "./IsometricCabinSvg";
import { PixelCapybaraSprite } from "./PixelCapybaraSprite";
import { useCapybaraLoadout } from "@/lib/useCapybaraLoadout";
import { resolveProfileUsername } from "@/lib/username";
import { HelpCircle } from "lucide-react";
import { FriendsPopover } from "./FriendsPopover";
import { BurrowChatPanel } from "./BurrowChatPanel";
import { BurrowWelcomeGuide } from "./BurrowWelcomeGuide";
import { PixelIcon, type PixelIconName } from "./ui/PixelIcons";

interface CabinHotspot {
  id: string;
  href: string;
  title: string;
  objectLabel: string;
  hint: string;
  positionClass: string;
  icon: PixelIconName;
}

interface FriendMoveState {
  x: number;
  y: number;
  facing: FacingDirection;
  isWalking: boolean;
}

interface BurrowRoomProps {
  data: BurrowData;
  initialCabinMessages?: ChatMessageRow[];
  initialPrivateMessages?: ChatMessageRow[];
  userSources?: QuestionSourceRow[];
  submateriProgress?: Record<string, UserSubmateriProgressRow>;
  chatSchemaReady?: boolean;
  todayHabitsDone?: number;
  todayStudyMinutes?: number;
  showGuideInitially?: boolean;
  openFriendsInitially?: boolean;
}

const CABIN_HOTSPOTS: CabinHotspot[] = [
  {
    id: "feynman-tutor",
    href: "/feynman-tutor",
    title: "Learn with Mapu",
    objectLabel: "Sudut Perapian",
    hint: "Jelaskan konsep UTBK lewat teks atau suara realtime bareng Mapu.",
    positionClass: "top-[55%] left-[21%]",
    icon: "mic",
  },
  {
    id: "bank-materi",
    href: "/materials",
    title: "Bank Materi",
    objectLabel: "Rak Buku Ek",
    hint: "Kurikulum lengkap Bagian A–H, playlist Alternatifa.Project & kiriman teman.",
    positionClass: "top-[38%] left-[41%]",
    icon: "books",
  },
  {
    id: "study-map",
    href: "/study-map",
    title: "Peta Belajar",
    objectLabel: "Jendela Hujan",
    hint: "Dashboard progres TPS vs Literasi, jadwal SNBT 2027 & peta Bagian A–H.",
    positionClass: "top-[37%] left-[72%]",
    icon: "map",
  },
  {
    id: "question-bank",
    href: "/question-bank",
    title: "Bank Soal & Ujian",
    objectLabel: "Meja Belajar",
    hint: "Latihan soal terarah & simulasi CBT UTBK berwaktu.",
    positionClass: "top-[71%] left-[70%]",
    icon: "sword",
  },
  {
    id: "habits",
    href: "/habits",
    title: "Kebiasaan Belajar",
    objectLabel: "Teh Hangat",
    hint: "Timer fokus, bacaan LBE, 42+ Flashcard KBBI & target harian.",
    positionClass: "top-[66%] left-[78%]",
    icon: "tea",
  },
  {
    id: "capybara-shop",
    href: "/capybara-shop",
    title: "Capybara & Toko",
    objectLabel: "Karpet Rajut",
    hint: "Ruang ganti Capybara 5-slot, Toko Blind Box & Kebun Tumbuh.",
    positionClass: "top-[77%] left-[33%]",
    icon: "gift",
  },
];

// Fallback isometric floor coordinates for online friends before they walk
const FRIEND_DEFAULT_SPOTS: ReadonlyArray<{
  x: number;
  y: number;
  facing: FacingDirection;
}> = [
  { x: 31, y: 74, facing: "right" },
  { x: 58, y: 76, facing: "left" },
  { x: 50, y: 66, facing: "left" },
  { x: 44, y: 84, facing: "right" },
];

const SELF_WALK_MS = 220;
const FRIEND_WALK_MS = 240;
const MOVE_BROADCAST_THROTTLE_MS = 60;
const CHAT_BUBBLE_TTL_MS = 7000;
const KEY_STEP_PCT = 4.2;

export function BurrowRoom({
  data,
  initialCabinMessages = [],
  initialPrivateMessages = [],
  userSources = [],
  submateriProgress = {},
  chatSchemaReady = false,
  todayHabitsDone = 0,
  todayStudyMinutes = 0,
  showGuideInitially = false,
  openFriendsInitially = false,
}: BurrowRoomProps) {
  const { profile, progression, capybara, friendsSchemaReady, unreadSharedCount } = data;
  const [guideOpen, setGuideOpen] = useState(showGuideInitially);

  useEffect(() => {
    if (showGuideInitially) {
      setGuideOpen(true);
      return;
    }
    if (data.isGuest) return;
    try {
      const seen = window.localStorage.getItem(`capytracker_guide_seen_v1:${profile.id || "guest"}`);
      if (seen !== "1") setGuideOpen(true);
    } catch {
      // Ignore storage errors
    }
  }, [showGuideInitially, profile.id, data.isGuest]);
  const { loadout: capyLoadout } = useCapybaraLoadout(profile.id, {
    fur: capybara.equipped_fur ?? undefined,
    head: capybara.equipped_accessory ?? "yuzu",
    outfit: capybara.equipped_outfit ?? null,
    unlocked: capybara.unlocked_items ?? undefined,
  });
  const greetingName = resolveProfileUsername(profile);

  const [friends, setFriends] = useState<AcceptedFriend[]>(data.friends);
  const [onlineFriends, setOnlineFriends] = useState<OnlineFriendPresence[]>(
    () => (data.isGuest ? GUEST_ONLINE_FRIENDS : [])
  );
  const [statusText, setStatusText] = useState<string>(STATUS_PRESETS[0]);
  const [hoveredSpot, setHoveredSpot] = useState<CabinHotspot | null>(null);
  const [showLabels, setShowLabels] = useState(false);
  const [isInvisible, setIsInvisible] = useState<boolean>(
    Boolean(profile.is_invisible)
  );

  // Smooth GPU walking state (self + live broadcast positions of accepted friends)
  const [pos, setPos] = useState<{ x: number; y: number }>(DEFAULT_CAPY_POS);
  const [facing, setFacing] = useState<FacingDirection>("right");
  const [isWalking, setIsWalking] = useState(false);
  const [friendMoves, setFriendMoves] = useState<
    Record<string, FriendMoveState>
  >({});

  // Persistent + live Cabin Chat & Private DMs + Pony Town speech bubbles
  const [chatBubbles, setChatBubbles] = useState<Record<string, string>>({});
  const [cabinMessages, setCabinMessages] =
    useState<ChatMessageRow[]>(initialCabinMessages);
  const [privateMessages, setPrivateMessages] =
    useState<ChatMessageRow[]>(initialPrivateMessages);

  const [cabinSize, setCabinSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 500,
  });

  const cabinRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const walkTimerRef = useRef<number | null>(null);
  const friendWalkTimersRef = useRef<Record<string, number>>({});
  const chatBubbleTimersRef = useRef<Record<string, number>>({});
  const lastMoveSentMsRef = useRef<number>(0);
  const trailingMoveTimerRef = useRef<number | null>(null);

  const latestStateRef = useRef<{
    x: number;
    y: number;
    facing: FacingDirection;
    statusText: string;
  }>({
    x: DEFAULT_CAPY_POS.x,
    y: DEFAULT_CAPY_POS.y,
    facing: "right",
    statusText: STATUS_PRESETS[0],
  });

  const acceptedFriendIds = useMemo(
    () => new Set(friends.map((f) => f.friend_id)),
    [friends]
  );
  const acceptedIdsRef = useRef<Set<string>>(acceptedFriendIds);

  useEffect(() => {
    latestStateRef.current = { x: pos.x, y: pos.y, facing, statusText };
  }, [pos.x, pos.y, facing, statusText]);

  // Measure cabin container once + on resize for pixel-exact translate3d(x, y, 0)
  useEffect(() => {
    const el = cabinRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCabinSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const showTimedChatBubble = useCallback((userId: string, text: string) => {
    const snippet = text.trim().slice(0, 80);
    if (!snippet) return;
    setChatBubbles((prev) => ({ ...prev, [userId]: snippet }));

    if (chatBubbleTimersRef.current[userId]) {
      window.clearTimeout(chatBubbleTimersRef.current[userId]);
    }
    chatBubbleTimersRef.current[userId] = window.setTimeout(() => {
      setChatBubbles((prev) => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
      delete chatBubbleTimersRef.current[userId];
    }, CHAT_BUBBLE_TTL_MS);
  }, []);

  const appendCabinMessage = useCallback((msg: ChatMessageRow) => {
    setCabinMessages((prev) =>
      prev.some((m) => m.id === msg.id) ? prev : [...prev.slice(-49), msg]
    );
  }, []);

  const appendPrivateMessage = useCallback((msg: ChatMessageRow) => {
    setPrivateMessages((prev) =>
      prev.some((m) => m.id === msg.id) ? prev : [...prev.slice(-99), msg]
    );
  }, []);

  // Instant zero-delay movement via Realtime broadcast (~60ms throttle, skipped in Invisible Mode)
  const broadcastMove = useCallback(
    (nextX: number, nextY: number, nextFacing: FacingDirection) => {
      if (isInvisible || !channelRef.current) return;

      const sendMove = (x: number, y: number, f: FacingDirection) => {
        if (!channelRef.current || isInvisible) return;
        lastMoveSentMsRef.current = Date.now();
        void channelRef.current.send({
          type: "broadcast",
          event: "capy-move",
          payload: { userId: profile.id, x, y, facing: f },
        });
      };

      const elapsed = Date.now() - lastMoveSentMsRef.current;
      if (elapsed >= MOVE_BROADCAST_THROTTLE_MS) {
        if (trailingMoveTimerRef.current) {
          window.clearTimeout(trailingMoveTimerRef.current);
          trailingMoveTimerRef.current = null;
        }
        sendMove(nextX, nextY, nextFacing);
      } else {
        if (trailingMoveTimerRef.current) {
          window.clearTimeout(trailingMoveTimerRef.current);
        }
        trailingMoveTimerRef.current = window.setTimeout(() => {
          trailingMoveTimerRef.current = null;
          const cur = latestStateRef.current;
          sendMove(cur.x, cur.y, cur.facing);
        }, MOVE_BROADCAST_THROTTLE_MS - elapsed);
      }
    },
    [isInvisible, profile.id]
  );

  const moveCapybaraTo = useCallback(
    (rawX: number, rawY: number) => {
      const clamped = clampToWalkableFloor(rawX, rawY);
      const prev = latestStateRef.current;
      if (
        Math.abs(clamped.x - prev.x) < 0.2 &&
        Math.abs(clamped.y - prev.y) < 0.2
      ) {
        return;
      }

      const nextFacing: FacingDirection =
        clamped.x < prev.x
          ? "left"
          : clamped.x > prev.x
            ? "right"
            : prev.facing;

      setPos(clamped);
      setFacing(nextFacing);
      setIsWalking(true);

      if (walkTimerRef.current) {
        window.clearTimeout(walkTimerRef.current);
      }
      walkTimerRef.current = window.setTimeout(() => {
        setIsWalking(false);
        walkTimerRef.current = null;
      }, SELF_WALK_MS);

      broadcastMove(clamped.x, clamped.y, nextFacing);
    },
    [broadcastMove]
  );

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
      if (trailingMoveTimerRef.current) {
        window.clearTimeout(trailingMoveTimerRef.current);
      }
      for (const timer of Object.values(friendWalkTimersRef.current)) {
        window.clearTimeout(timer);
      }
      for (const timer of Object.values(chatBubbleTimersRef.current)) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  // Keyboard WASD / Arrow movement (strictly ignored when typing in chat/inputs/selects)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      let dx = 0;
      let dy = 0;
      switch (e.key) {
        case "ArrowUp":
        case "w":
        case "W":
          dy = -KEY_STEP_PCT;
          break;
        case "ArrowDown":
        case "s":
        case "S":
          dy = KEY_STEP_PCT;
          break;
        case "ArrowLeft":
        case "a":
        case "A":
          dx = -KEY_STEP_PCT;
          break;
        case "ArrowRight":
        case "d":
        case "D":
          dx = KEY_STEP_PCT;
          break;
        default:
          return;
      }

      e.preventDefault();
      const cur = latestStateRef.current;
      moveCapybaraTo(cur.x + dx, cur.y + dy);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [moveCapybaraTo]);

  function handleCabinClick(e: React.MouseEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement | null;
    if (target?.closest("a, button, select, input, form")) return;
    const rect = cabinRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return;

    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    moveCapybaraTo(rawX, rawY);
  }

  useEffect(() => {
    acceptedIdsRef.current = acceptedFriendIds;
    if (channelRef.current) {
      const state = channelRef.current.presenceState() as PresenceRecord;
      setOnlineFriends(
        filterOnlineAcceptedFriends(state, profile.id, acceptedFriendIds)
      );
    }
  }, [acceptedFriendIds, profile.id]);

  // Realtime Presence (online/offline + profile + study status) + Broadcast (capy-move + cabin-chat)
  useEffect(() => {
    if (data.isGuest) {
      setOnlineFriends(isInvisible ? [] : GUEST_ONLINE_FRIENDS);
      return;
    }
    if (isInvisible) {
      setOnlineFriends([]);
      setFriendMoves({});
      return;
    }

    let supabase: ReturnType<typeof createSupabaseBrowserClient>;
    try {
      supabase = createSupabaseBrowserClient();
    } catch {
      return;
    }

    const channel = supabase.channel(BURROW_PRESENCE_CHANNEL, {
      config: { presence: { key: profile.id } },
    });
    channelRef.current = channel;

    const syncPresence = () => {
      const state = channel.presenceState() as PresenceRecord;
      const filtered = filterOnlineAcceptedFriends(
        state,
        profile.id,
        acceptedIdsRef.current
      );
      setOnlineFriends(filtered);
    };

    channel
      .on("presence", { event: "sync" }, syncPresence)
      .on("presence", { event: "join" }, syncPresence)
      .on("presence", { event: "leave" }, syncPresence)
      .on("broadcast", { event: "capy-move" }, ({ payload }) => {
        if (!payload || typeof payload.userId !== "string") return;
        const senderId = payload.userId;
        if (senderId === profile.id || !acceptedIdsRef.current.has(senderId)) {
          return;
        }
        const clamped = clampToWalkableFloor(
          Number(payload.x ?? DEFAULT_CAPY_POS.x),
          Number(payload.y ?? DEFAULT_CAPY_POS.y)
        );
        const friendFacing: FacingDirection =
          payload.facing === "left" ? "left" : "right";

        setFriendMoves((prev) => ({
          ...prev,
          [senderId]: {
            x: clamped.x,
            y: clamped.y,
            facing: friendFacing,
            isWalking: true,
          },
        }));

        if (friendWalkTimersRef.current[senderId]) {
          window.clearTimeout(friendWalkTimersRef.current[senderId]);
        }
        friendWalkTimersRef.current[senderId] = window.setTimeout(() => {
          setFriendMoves((prev) => {
            const existing = prev[senderId];
            if (!existing) return prev;
            return {
              ...prev,
              [senderId]: { ...existing, isWalking: false },
            };
          });
          delete friendWalkTimersRef.current[senderId];
        }, FRIEND_WALK_MS);
      })
      .on("broadcast", { event: "cabin-chat" }, ({ payload }) => {
        if (!payload || typeof payload.userId !== "string") return;
        const senderId = payload.userId;
        if (senderId === profile.id || !acceptedIdsRef.current.has(senderId)) {
          return;
        }
        const cleanText = String(payload.text ?? "").trim().slice(0, 280);
        if (!cleanText && !payload.attachment) return;
        const senderName = String(payload.senderName ?? "Friend").slice(0, 30);
        showTimedChatBubble(senderId, cleanText || "Shared a study material!");
        appendCabinMessage({
          id: String(payload.id ?? `bc-${Date.now()}`),
          sender_id: senderId,
          sender_name: senderName,
          text: cleanText,
          attachment: payload.attachment ?? null,
          created_at: String(payload.createdAt ?? new Date().toISOString()),
        });
      })
      .on("broadcast", { event: "cabin-delete" }, ({ payload }) => {
        if (!payload || typeof payload.messageId !== "string") return;
        const msgId = payload.messageId;
        setCabinMessages((prev) => prev.filter((m) => m.id !== msgId));
      })
      .on("broadcast", { event: "cabin-react" }, ({ payload }) => {
        if (!payload || typeof payload.messageId !== "string") return;
        const msgId = payload.messageId;
        const nextReactions =
          payload.reactions && typeof payload.reactions === "object"
            ? (payload.reactions as Record<string, string[]>)
            : {};
        setCabinMessages((prev) =>
          prev.map((m) =>
            m.id === msgId ? { ...m, reactions: nextReactions } : m
          )
        );
      })
      .on("broadcast", { event: "private-dm" }, ({ payload }) => {
        if (!payload || typeof payload.userId !== "string") return;
        const senderId = payload.userId;
        const recipientId = String(payload.recipientId ?? "");
        if (
          recipientId !== profile.id ||
          !acceptedIdsRef.current.has(senderId)
        ) {
          return;
        }
        appendPrivateMessage({
          id: String(payload.id ?? `dm-${Date.now()}`),
          sender_id: senderId,
          recipient_id: recipientId,
          sender_name: String(payload.senderName ?? "Friend").slice(0, 30),
          text: String(payload.text ?? "").trim().slice(0, 280),
          attachment: payload.attachment ?? null,
          is_read: false,
          created_at: String(payload.createdAt ?? new Date().toISOString()),
        });
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          const cur = latestStateRef.current;
          await channel.track({
            userId: profile.id,
            displayName: greetingName,
            capybaraName: capybara.capybara_name,
            equippedAccessory: capybara.equipped_accessory,
            mood: capybara.mood,
            statusText: cur.statusText,
          });
        }
      });

    return () => {
      channelRef.current = null;
      supabase.removeChannel(channel);
    };
  }, [
    isInvisible,
    profile.id,
    greetingName,
    capybara.capybara_name,
    capybara.equipped_accessory,
    capybara.mood,
    showTimedChatBubble,
    appendCabinMessage,
    appendPrivateMessage,
    data.isGuest,
  ]);

  function handleStatusChange(nextStatus: string) {
    setStatusText(nextStatus);
    if (!isInvisible && channelRef.current) {
      void channelRef.current.track({
        userId: profile.id,
        displayName: greetingName,
        capybaraName: capybara.capybara_name,
        equippedAccessory: capybara.equipped_accessory,
        mood: capybara.mood,
        statusText: nextStatus,
      });
    }
  }

  const handleSendCabinBroadcast = useCallback(
    (msg: ChatMessageRow) => {
      showTimedChatBubble(profile.id, msg.text || "Shared a study material!");
      if (!isInvisible && channelRef.current) {
        void channelRef.current.send({
          type: "broadcast",
          event: "cabin-chat",
          payload: {
            id: msg.id,
            userId: profile.id,
            senderName: msg.sender_name,
            text: msg.text,
            attachment: msg.attachment,
            createdAt: msg.created_at,
          },
        });
      }
    },
    [isInvisible, profile.id, showTimedChatBubble]
  );

  const handleSendDmBroadcast = useCallback(
    (msg: ChatMessageRow) => {
      if (!isInvisible && channelRef.current && msg.recipient_id) {
        void channelRef.current.send({
          type: "broadcast",
          event: "private-dm",
          payload: {
            id: msg.id,
            userId: profile.id,
            recipientId: msg.recipient_id,
            senderName: msg.sender_name,
            text: msg.text,
            attachment: msg.attachment,
            createdAt: msg.created_at,
          },
        });
      }
    },
    [isInvisible, profile.id]
  );

  const handleCabinMessageDeleted = useCallback((messageId: string) => {
    setCabinMessages((prev) => prev.filter((m) => m.id !== messageId));
    if (channelRef.current) {
      void channelRef.current.send({
        type: "broadcast",
        event: "cabin-delete",
        payload: { messageId },
      });
    }
  }, []);

  const handlePrivateMessageDeleted = useCallback((messageId: string) => {
    setPrivateMessages((prev) => prev.filter((m) => m.id !== messageId));
  }, []);

  const handleCabinReactionUpdated = useCallback(
    (messageId: string, reactions: Record<string, string[]>) => {
      setCabinMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
      );
      if (channelRef.current) {
        void channelRef.current.send({
          type: "broadcast",
          event: "cabin-react",
          payload: { messageId, reactions },
        });
      }
    },
    []
  );

  function handleFriendAdded(newFriend: AcceptedFriend) {
    setFriends((prev) =>
      prev.some((f) => f.friend_id === newFriend.friend_id)
        ? prev
        : [newFriend, ...prev]
    );
  }

  const countdown = formatUtbkCountdown(
    profile.target_date,
    profile.daily_study_target_mins
  );
  const visibleOnlineFriends = isInvisible
    ? []
    : onlineFriends.slice(0, FRIEND_DEFAULT_SPOTS.length);

  const selfPxX = (pos.x / 100) * cabinSize.width;
  const selfPxY = (pos.y / 100) * cabinSize.height;
  const selfBubbleText = chatBubbles[profile.id] ?? statusText;
  const selfIsChatBubble = Boolean(chatBubbles[profile.id]);

  return (
    <div className="min-w-0 space-y-4">
      {/* Main 2.5D Isometric Rainy-Night Cabin Panel */}
      <section className="pixel-box overflow-visible">
        {/* Compact Cabin Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#5C4033]/60 bg-[#2D1B10] px-3 sm:px-4 py-2.5 text-[#fffdf9]">
          <div className="flex items-center gap-2.5">
            <h1 className="font-pixel text-xs sm:text-sm text-[#E9A825]">
              THE BURROW
            </h1>
            {isInvisible ? (
              <span className="inline-flex items-center gap-1.5 border border-[#8c583a] bg-[#261710] px-2 py-0.5 text-[11px] font-semibold text-[#E9A825]">
                <PixelIcon name="eyeOff" className="h-3.5 w-3.5" />
                <span>Fokus Mandiri</span>
              </span>
            ) : (
              <span className="hidden sm:inline-block border border-[#8c583a]/70 bg-[#261710] px-2 py-0.5 text-[11px] font-semibold text-[#faf3e6]">
                {countdown.badgeText}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#8c583a]/80 bg-[#261710] px-2.5 py-1">
              <PixelIcon name="speech" className="h-3.5 w-3.5 shrink-0" />
              <label htmlFor="burrow-status-select" className="sr-only">
                Status belajar di kabin
              </label>
              <select
                id="burrow-status-select"
                value={statusText}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#faf3e6] focus:outline-none cursor-pointer"
              >
                {STATUS_PRESETS.map((preset) => (
                  <option
                    key={preset}
                    value={preset}
                    className="bg-[#261710] text-[#faf3e6]"
                  >
                    {preset}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              aria-label="Buka panduan visual cara pakai"
              className="pixel-btn inline-flex min-h-[38px] items-center gap-1.5 bg-[#523424] px-2.5 py-1.5 text-xs font-bold text-[#E9A825] hover:bg-[#66412d] cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Panduan</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLabels((prev) => !prev)}
              aria-pressed={showLabels}
              className={`pixel-btn inline-flex min-h-[38px] items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                showLabels
                  ? "bg-[#E9A825] text-[#2D1B10]"
                  : "bg-[#523424] text-[#faf3e6] hover:bg-[#66412d]"
              }`}
            >
              <PixelIcon name="tag" className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{showLabels ? "Tutup Label" : "Label"}</span>
            </button>

            <FriendsPopover
              userId={profile.id}
              friendCode={profile.friend_code}
              friendsSchemaReady={friendsSchemaReady}
              friends={friends}
              onlineFriends={onlineFriends}
              isInvisible={isInvisible}
              onToggleInvisible={setIsInvisible}
              onFriendAdded={handleFriendAdded}
              defaultOpen={openFriendsInitially}
            />
          </div>
        </div>

        {/* 2.5D Isometric Rainy-Night Cabin Viewport */}
        <div
          ref={cabinRef}
          onClick={handleCabinClick}
          onMouseLeave={() => setHoveredSpot(null)}
          className="relative aspect-[16/10] w-full min-h-[340px] max-h-[540px] overflow-hidden bg-[#23140e] cursor-pointer select-none"
        >
          <IsometricCabinSvg />

          {/* Interactive Cabin Pins + Unread Friend Gift Badge on Oak Bookshelf */}
          {CABIN_HOTSPOTS.map((spot) => {
            const isHovered = hoveredSpot?.id === spot.id;
            const revealLabel = showLabels || isHovered;
            const hasGiftBadge =
              spot.id === "bank-materi" && unreadSharedCount > 0;

            return (
              <Link
                key={spot.id}
                href={hasGiftBadge ? "/materials?tab=shared" : spot.href}
                aria-label={`${spot.title} (${spot.objectLabel})`}
                onMouseEnter={() => setHoveredSpot(spot)}
                onFocus={() => setHoveredSpot(spot)}
                onBlur={() => setHoveredSpot(null)}
                className={`group absolute ${spot.positionClass} z-10 -translate-x-1/2 -translate-y-1/2 focus-visible:outline-none`}
              >
                {revealLabel && (
                  <span className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 whitespace-nowrap border-2 border-[#3b261c] bg-[#fffdf9] px-2 py-0.5 text-[10px] font-bold text-[#2a1810] shadow-[0_2px_0_0_#3b261c]">
                    {spot.title}
                    {hasGiftBadge ? ` (${unreadSharedCount} gift)` : ""}
                  </span>
                )}
                <span
                  className={`relative flex h-7 w-7 items-center justify-center border-2 transition-transform duration-150 ${
                    isHovered
                      ? "scale-110 border-[#fffdf9] bg-[#ffd166] shadow-[0_0_0_3px_rgba(255,209,102,0.35),0_3px_0_0_#3b261c]"
                      : "border-[#3b261c] bg-[#faf3e6]/90 shadow-[0_2px_0_0_#3b261c] group-hover:scale-110 group-hover:bg-[#ffd166]"
                  }`}
                >
                  <PixelIcon name={spot.icon} className="h-4 w-4" />
                  {hasGiftBadge && (
                    <span
                      title={`${unreadSharedCount} unread shared material`}
                      className="absolute -right-2 -top-2 border border-[#3b261c] bg-[#c84b31] px-1 py-0.2 font-pixel text-[7px] text-[#ffd166]"
                    >
                      +{unreadSharedCount}
                    </span>
                  )}
                </span>
              </Link>
            );
          })}

          {/* Current User's Walkable Capybara (Compact Proportional Bubble & Nametag) */}
          <div
            className="pointer-events-none absolute left-0 top-0 z-20 flex flex-col items-center will-change-transform"
            style={{
              transform: `translate3d(${selfPxX}px, ${selfPxY}px, 0) translate(-50%, -85%)`,
              transition: "transform 180ms linear",
            }}
          >
            <div
              className={`mb-0.5 max-w-[110px] truncate border px-1.5 py-0.5 text-center text-[9px] font-semibold leading-tight shadow-[0_2px_0_0_#3b261c] ${
                selfIsChatBubble
                  ? "border-[#3b261c] bg-[#ffd166] text-[#2a1810]"
                  : "border-[#3b261c] bg-[#fffdf9] text-[#2a1810]"
              }`}
            >
              {selfBubbleText}
            </div>
            <div className={isWalking ? "capy-waddle" : undefined}>
              <PixelCapybaraSprite
                className="h-14 w-14 sm:h-16 sm:w-16 drop-shadow-[0_3px_0_rgba(38,23,16,0.75)]"
                mood={capybara.mood}
                fur={capyLoadout.fur}
                accessory={capyLoadout.head}
                outfit={capyLoadout.outfit}
                prop={capyLoadout.prop}
                face={capyLoadout.face}
                variantIndex={0}
                flipX={facing === "left"}
              />
            </div>
            <span className="mt-0.5 max-w-[110px] truncate border border-[#3b261c] bg-[#3b261c] px-1.5 py-0.5 font-pixel text-[8px] text-[#ffd166]">
              {capybara.capybara_name}
            </span>
          </div>

          {/* Pony Town-Style Online-Only Accepted Friends (Instant 180ms Broadcast Walk) */}
          {visibleOnlineFriends.map((friend, idx) => {
            const fallback = FRIEND_DEFAULT_SPOTS[idx];
            const liveMove = friendMoves[friend.userId];
            const fx = liveMove?.x ?? fallback.x;
            const fy = liveMove?.y ?? fallback.y;
            const friendFacing = liveMove?.facing ?? fallback.facing;
            const friendIsWalking = Boolean(liveMove?.isWalking);
            const friendPxX = (fx / 100) * cabinSize.width;
            const friendPxY = (fy / 100) * cabinSize.height;
            const friendChat = chatBubbles[friend.userId];
            const bubbleText = friendChat ?? friend.statusText;

            return (
              <div
                key={friend.userId}
                className="pointer-events-none absolute left-0 top-0 z-20 flex flex-col items-center will-change-transform"
                style={{
                  transform: `translate3d(${friendPxX}px, ${friendPxY}px, 0) translate(-50%, -85%)`,
                  transition: "transform 180ms linear",
                }}
              >
                <div
                  className={`mb-0.5 max-w-[110px] truncate border px-1.5 py-0.5 text-center text-[9px] font-semibold leading-tight shadow-[0_2px_0_0_#3b261c] ${
                    friendChat
                      ? "border-[#3b261c] bg-[#ffd166] text-[#2a1810]"
                      : "border-[#3b261c] bg-[#faf3e6] text-[#2a1810]"
                  }`}
                >
                  {bubbleText}
                </div>
                <div className={friendIsWalking ? "capy-waddle" : undefined}>
                  <PixelCapybaraSprite
                    className="h-12 w-12 sm:h-14 sm:w-14 drop-shadow-[0_3px_0_rgba(38,23,16,0.7)]"
                    mood={friend.mood}
                    accessory={friend.equippedAccessory}
                    variantIndex={idx + 1}
                    flipX={friendFacing === "left"}
                  />
                </div>
                <span className="mt-0.5 inline-flex max-w-[110px] items-center gap-1 truncate border border-[#2d6336] bg-[#e7f6e9] px-1.5 py-0.5 font-pixel text-[8px] text-[#173a1d]">
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 shrink-0 bg-[#2d6336]"
                  />
                  <span className="truncate">{friend.capybaraName}</span>
                </span>
              </div>
            );
          })}

          {/* Subtle Bottom Cabin Info Strip */}
          <div className="pointer-events-none absolute inset-x-3 bottom-2 z-30 flex items-center justify-between gap-3 border-2 border-[#3b261c] bg-[#261710] px-3 py-1 text-[11px] text-[#faf3e6]">
            {hoveredSpot ? (
              <p className="truncate">
                <span className="mr-2 font-pixel text-[8px] text-[#ffd166]">
                  {hoveredSpot.title.toUpperCase()}
                </span>
                <span>{hoveredSpot.hint}</span>
              </p>
            ) : isInvisible ? (
              <p className="truncate text-[#E9A825]">
                Mode Tak Terlihat • Fokus Mandiri — klik lantai atau tombol WASD/Panah untuk berjalan
              </p>
            ) : (
              <p className="truncate text-[#e6d5bc]">
                Klik lantai atau tekan WASD/Panah untuk berjalan ·{" "}
                {onlineFriends.length > 0
                  ? `${onlineFriends.length} teman sedang online`
                  : "Sesi belajar mandiri yang hangat"}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Compact Daily Summary Strip */}
      <section className="pixel-box p-3.5 sm:p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="font-pixel text-[10px] text-[#D97724]">
              RINGKASAN HARIAN
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-muted)] tabular-nums">
              Kebiasaan: <strong>{todayHabitsDone}/4</strong> • Fokus:{" "}
              <strong>{todayStudyMinutes}m</strong>/{profile.daily_study_target_mins}m • Streak:{" "}
              <strong>{progression.streak} hr</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/feynman-tutor"
              className="pixel-btn inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-1.5 bg-[#D97724] px-3 py-1.5 text-xs font-bold text-[#FFFDF9]"
            >
              <span>Learn with Mapu</span>
            </Link>
            <Link
              href="/habits"
              className="pixel-btn inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-1.5 bg-[#3A7D44] px-3 py-1.5 text-xs font-bold text-[#FFFDF9]"
            >
              <span>Mulai Kebiasaan</span>
            </Link>
            <Link
              href="/study-map"
              className="pixel-btn inline-flex min-h-[40px] sm:min-h-[36px] items-center gap-1.5 bg-[#FAF3E6] px-3 py-1.5 text-xs font-bold text-[#2D1B10] rpg-subcard"
            >
              <span>Peta Belajar</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Fluid Cozy Pixel Chat Panel: Cabin Chat + Private DM + Reactions + Favorites */}
      <BurrowChatPanel
        userId={profile.id}
        senderName={greetingName}
        isAdmin={Boolean(data.isAdmin)}
        progression={progression}
        isInvisible={isInvisible}
        friends={friends}
        onlineFriendIds={new Set(onlineFriends.map((f) => f.userId))}
        cabinMessages={cabinMessages}
        privateMessages={privateMessages}
        sources={userSources}
        submateriProgress={submateriProgress}
        schemaReady={chatSchemaReady}
        onSendCabinBroadcast={handleSendCabinBroadcast}
        onSendDmBroadcast={handleSendDmBroadcast}
        onCabinMessageAdded={appendCabinMessage}
        onPrivateMessageAdded={appendPrivateMessage}
        onCabinMessageDeleted={handleCabinMessageDeleted}
        onPrivateMessageDeleted={handlePrivateMessageDeleted}
        onCabinReactionUpdated={handleCabinReactionUpdated}
      />

      <BurrowWelcomeGuide
        userId={profile.id}
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        fur={capyLoadout.fur}
        head={capyLoadout.head}
        outfit={capyLoadout.outfit}
        prop={capyLoadout.prop}
        face={capyLoadout.face}
      />
    </div>
  );
}
