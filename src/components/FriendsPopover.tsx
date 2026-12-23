"use client";

import React, { useEffect, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { GUEST_READONLY_MESSAGE, isGuestUserId } from "@/lib/guest";
import type { AcceptedFriend, OnlineFriendPresence } from "@/lib/types";
import { PixelButton, useToast } from "./ui/PixelUI";
import { PixelIcon } from "./ui/PixelIcons";

interface AddFriendRpcResult {
  friend_id: string;
  display_name: string;
  capybara_name: string;
  already_friends: boolean;
}

export function FriendsPopover({
  userId,
  friendCode,
  friendsSchemaReady,
  friends,
  onlineFriends,
  isInvisible,
  onToggleInvisible,
  onFriendAdded,
  defaultOpen = false,
}: {
  userId: string;
  friendCode: string | null;
  friendsSchemaReady: boolean;
  friends: AcceptedFriend[];
  onlineFriends: OnlineFriendPresence[];
  isInvisible: boolean;
  onToggleInvisible: (next: boolean) => void;
  onFriendAdded: (friend: AcceptedFriend) => void;
  defaultOpen?: boolean;
}) {
  const { pushToast } = useToast();
  const [open, setOpen] = useState(defaultOpen);
  const [inputCode, setInputCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [togglingInvisible, setTogglingInvisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const isGuest = isGuestUserId(userId);

  const onlineIds = new Set(onlineFriends.map((f) => f.userId));

  async function handleToggleInvisible() {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    const nextValue = !isInvisible;
    onToggleInvisible(nextValue);
    pushToast(
      nextValue
        ? "Invisible Mode ON — Solo Focus active."
        : "Invisible Mode OFF — Back online in The Burrow.",
      "info"
    );

    if (!friendsSchemaReady) return;
    setTogglingInvisible(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase
        .from("profiles")
        .update({ is_invisible: nextValue })
        .eq("id", userId)
        .select("id")
        .single();
      if (error) {
        // Silently keep local solo focus if column isn't migrated yet
        console.warn("Could not persist is_invisible:", error.message);
      }
    } finally {
      setTogglingInvisible(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  async function handleCopyCode() {
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    if (!friendCode) return;
    try {
      await navigator.clipboard.writeText(friendCode);
      pushToast(`Copied friend code ${friendCode}`, "success");
      return;
    } catch {
      const area = document.createElement("textarea");
      area.value = friendCode;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.focus();
      area.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(area);
      pushToast(
        copied
          ? `Copied friend code ${friendCode}`
          : "Select and copy your friend code manually.",
        copied ? "success" : "info"
      );
    }
  }

  async function handleAddFriend(e: React.FormEvent) {
    e.preventDefault();
    if (isGuest) {
      pushToast(GUEST_READONLY_MESSAGE, "info");
      return;
    }
    setErrorMsg("");

    const cleanCode = inputCode.trim().toUpperCase();
    if (!cleanCode) {
      setErrorMsg("Enter a friend code (e.g. CAPY-7F2A9B).");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.rpc("add_friend_by_code", {
        target_code: cleanCode,
      });

      if (error) {
        setErrorMsg(error.message);
        pushToast(error.message, "error");
        return;
      }

      const result = data as AddFriendRpcResult | null;
      if (result?.friend_id) {
        onFriendAdded({
          friend_id: result.friend_id,
          display_name: result.display_name || "Study Buddy",
          capybara_name: result.capybara_name || "Mochi",
          equipped_accessory: null,
        });
        setInputCode("");
        pushToast(
          result.already_friends
            ? `${result.display_name} is already in your friends list.`
            : `Added ${result.display_name}! Their Capybara appears when online.`,
          "success"
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not add friend right now.";
      setErrorMsg(msg);
      pushToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="pixel-btn inline-flex items-center gap-2 bg-[#faf3e6] px-3 py-1.5 text-xs font-bold text-[#3b261c] hover:bg-[#fffdf9] cursor-pointer"
      >
        <PixelIcon
          name={isInvisible ? "eyeOff" : "friends"}
          className="h-4 w-4"
        />
        <span>{isInvisible ? "Solo Focus" : "Friends & Code"}</span>
        <span
          className={`inline-flex items-center gap-1 border px-1.5 py-0.5 font-pixel text-[9px] ${
            isInvisible
              ? "border-[#8c583a] bg-[#e8d6bc] text-[#3b261c]"
              : onlineFriends.length > 0
                ? "border-[#2d6336] bg-[#c7e6cb] text-[#173a1d]"
                : "border-[#8c583a] bg-[#f2e4c9] text-[#5c3a21]"
          }`}
        >
          {isInvisible ? (
            "OFF"
          ) : (
            <>
              <span
                aria-hidden="true"
                className={`inline-block h-1.5 w-1.5 ${
                  onlineFriends.length > 0 ? "bg-[#2d6336]" : "bg-[#8c583a]"
                }`}
              />
              {onlineFriends.length}
            </>
          )}
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Friends and Friend Code"
          className="absolute right-0 top-full z-40 mt-2 w-80 sm:w-96 border-3 border-[#3b261c] bg-[#fffdf9] p-4 shadow-[0_6px_0_0_#3b261c]"
        >
          <div className="mb-3 flex items-center justify-between border-b-2 border-[#eadcc2] pb-2">
            <h3 className="font-pixel text-[11px] text-[#3b261c]">
              BURROW FRIENDS
            </h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close friends popover"
              className="border-2 border-[#3b261c] bg-[#faf3e6] px-1.5 py-0.5 font-pixel text-[9px] text-[#3b261c] hover:bg-[#ffd166] cursor-pointer"
            >
              X
            </button>
          </div>

          {/* Invisible Mode (Solo Focus) Toggle — always accessible */}
          <div className="mb-3 flex items-center justify-between gap-2 border-2 border-[#d4be98] bg-[#faf3e6] px-2.5 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <PixelIcon name="eyeOff" className="h-4 w-4" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#3b261c]">
                  Invisible Mode
                </p>
                <p className="text-[11px] text-[#6e4e37]">
                  Hide presence & study solo
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isInvisible}
              disabled={togglingInvisible}
              onClick={handleToggleInvisible}
              className={`shrink-0 border-2 px-2.5 py-1 font-pixel text-[9px] cursor-pointer transition-colors ${
                isInvisible
                  ? "border-[#3b261c] bg-[#3b261c] text-[#ffd166]"
                  : "border-[#8c583a] bg-[#fffdf9] text-[#5c3a21] hover:bg-[#f2e4c9]"
              }`}
            >
              {isInvisible ? "ON" : "OFF"}
            </button>
          </div>

          {!friendsSchemaReady ? (
            <div className="border-2 border-[#8c583a] bg-[#faf3e6] p-3 text-xs text-[#3b261c]">
              <p className="font-bold">Run Friends Migration First</p>
              <p className="mt-1 leading-relaxed text-[#6e4e37]">
                Run{" "}
                <code className="font-mono font-bold text-[#3b261c]">
                  supabase/friends_migration.sql
                </code>{" "}
                in Supabase SQL Editor, then refresh to enable friend codes and
                live presence.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Own Friend Code */}
              <div className="border-2 border-[#8c583a] bg-[#faf3e6] p-2.5">
                <p className="font-pixel text-[9px] text-[#6e4e37]">
                  YOUR FRIEND CODE
                </p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <code className="font-mono text-sm font-bold tracking-wider text-[#3b261c]">
                    {friendCode ?? "—"}
                  </code>
                  <PixelButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={!friendCode}
                    onClick={handleCopyCode}
                  >
                    COPY
                  </PixelButton>
                </div>
              </div>

              {/* Add Friend by Code */}
              <form onSubmit={handleAddFriend} className="space-y-2">
                <label
                  htmlFor="add-friend-code-input"
                  className="block text-xs font-bold text-[#3b261c]"
                >
                  Add Friend by Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="add-friend-code-input"
                    type="text"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                    placeholder="CAPY-XXXXXX"
                    maxLength={20}
                    className="pixel-input min-w-0 flex-1 bg-[#FFFDF9] px-2.5 py-1.5 font-mono text-xs uppercase text-[#3B261C] placeholder:text-[#8C583A]/60"
                  />
                  <PixelButton
                    type="submit"
                    variant="moss"
                    size="sm"
                    loading={submitting}
                  >
                    ADD
                  </PixelButton>
                </div>
                {errorMsg && (
                  <p className="text-xs font-semibold text-[#9e341e]">
                    {errorMsg}
                  </p>
                )}
              </form>

              {/* Accepted Friends Online/Offline List */}
              <div className="border-t-2 border-[#eadcc2] pt-3">
                <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-[#6e4e37]">
                  <span>ACCEPTED FRIENDS ({friends.length})</span>
                  <span>{onlineFriends.length} IN CABIN</span>
                </div>

                {friends.length === 0 ? (
                  <p className="text-xs text-[#6e4e37]">
                    No friends added yet. Share your code—online friends appear
                    automatically on the cabin cushions.
                  </p>
                ) : (
                  <ul className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
                    {friends.map((friend) => {
                      const isOnline = onlineIds.has(friend.friend_id);
                      const live = onlineFriends.find(
                        (f) => f.userId === friend.friend_id
                      );
                      return (
                        <li
                          key={friend.friend_id}
                          className="flex items-center justify-between gap-2 border border-[#e3d2b4] bg-[#faf3e6] px-2.5 py-1.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#2a1810]">
                              {friend.display_name}{" "}
                              <span className="font-normal text-[#6e4e37]">
                                ({friend.capybara_name})
                              </span>
                            </p>
                            {isOnline && live?.statusText && (
                              <p className="truncate text-[11px] text-[#4e8b57]">
                                &ldquo;{live.statusText}&rdquo;
                              </p>
                            )}
                          </div>
                          <span
                            className={`shrink-0 border px-1.5 py-0.5 font-pixel text-[8px] ${
                              isOnline
                                ? "border-[#2d6336] bg-[#c7e6cb] text-[#173a1d]"
                                : "border-[#c9b393] bg-[#fffdf9] text-[#6e4e37]"
                            }`}
                          >
                            {isOnline ? "ONLINE" : "OFFLINE"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
