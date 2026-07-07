"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { dayKey, formatDayDivider } from "@/lib/time";
import { decryptMessage } from "@/lib/encryption";
import { MessageBubble } from "@/components/chat/message-bubble";
import { DayDivider } from "@/components/chat/day-divider";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import type { ChatMessage, PublicProfile } from "@/types/chat";

interface Props {
  messages: ChatMessage[];
  myUid: string;
  otherProfile: PublicProfile | null;
  otherTyping: boolean;
  hasMore: boolean;
  loadMore: () => void;
  onSeen: () => void;
  // Loop 4 Extensions
  searchTerm?: string;
  activeMatchIndex?: number;
  onTotalMatchesChange?: (count: number) => void;
  onQuoteReply?: (message: ChatMessage) => void;
  onStartEdit?: (message: ChatMessage) => void;
  onToggleReaction?: (messageId: string, emoji: string) => void;
  onDeleteMessage?: (messageId: string, everyone: boolean) => void;
  onPinMessage?: (messageId: string, text: string, senderName: string) => void;
  onCancelUpload?: (id: string) => void;
}

const GROUP_WINDOW_MS = 5 * 60 * 1000;

export function MessageList({
  messages,
  myUid,
  otherProfile,
  otherTyping,
  hasMore,
  loadMore,
  onSeen,
  searchTerm = "",
  activeMatchIndex = 0,
  onTotalMatchesChange,
  onQuoteReply,
  onStartEdit,
  onToggleReaction,
  onDeleteMessage,
  onPinMessage,
  onCancelUpload,
}: Props) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const prevScrollHeight = React.useRef(0);
  const wasNearBottom = React.useRef(true);
  const lastCount = React.useRef(0);

  // Unread divider state (locked on first load of the thread)
  const [firstUnreadId, setFirstUnreadId] = React.useState<string | null>(null);
  const hasInitializedUnread = React.useRef(false);

  React.useEffect(() => {
    if (messages.length > 0 && !hasInitializedUnread.current) {
      // Find the oldest message sent by the other person that hasn't been seen yet
      const found = messages.find((m) => m.senderId !== myUid && !m.seenAt);
      if (found) {
        setFirstUnreadId(found.id);
      }
      hasInitializedUnread.current = true;
    }
  }, [messages, myUid]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    wasNearBottom.current = distance < 120;

    if (el.scrollTop < 48 && hasMore) {
      prevScrollHeight.current = el.scrollHeight;
      loadMore();
    }
  };

  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const grew = messages.length > lastCount.current;
    const prependedHistory =
      prevScrollHeight.current > 0 && el.scrollHeight > prevScrollHeight.current;

    if (prependedHistory) {
      el.scrollTop = el.scrollHeight - prevScrollHeight.current;
      prevScrollHeight.current = 0;
    } else if (wasNearBottom.current || lastCount.current === 0) {
      bottomRef.current?.scrollIntoView({
        behavior: grew && lastCount.current !== 0 ? "smooth" : "auto",
      });
    }
    lastCount.current = messages.length;
  }, [messages]);

  React.useLayoutEffect(() => {
    if (otherTyping && wasNearBottom.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [otherTyping]);

  const newestIncomingId = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m && m.receiverId === myUid) return m.id + (m.seenAt ? "s" : "");
    }
    return null;
  }, [messages, myUid]);

  React.useEffect(() => {
    if (newestIncomingId && wasNearBottom.current) onSeen();
  }, [newestIncomingId, onSeen]);

  // Search matches extraction
  const matches = React.useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return [];
    return messages
      .filter((m) => {
        if (m.messageType !== "text" || m.deletedForEveryone) return false;
        try {
          return decryptMessage(m.cipherText).toLowerCase().includes(term);
        } catch {
          return false;
        }
      })
      .map((m) => m.id);
  }, [messages, searchTerm]);

  // Notify parent of total matches count
  React.useEffect(() => {
    onTotalMatchesChange?.(matches.length);
  }, [matches, onTotalMatchesChange]);

  // Scroll to active search match
  React.useEffect(() => {
    const term = searchTerm.trim();
    if (term && matches.length > 0 && activeMatchIndex >= 0 && activeMatchIndex < matches.length) {
      const matchId = matches[activeMatchIndex];
      const el = document.getElementById(`msg-${matchId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("bg-primary/20", "dark:bg-primary/30", "transition-all", "duration-500");
        const timer = setTimeout(() => {
          el.classList.remove("bg-primary/20", "dark:bg-primary/30");
        }, 1500);
        return () => clearTimeout(timer);
      }
    }
  }, [activeMatchIndex, matches, searchTerm]);

  // Scroll to quoted message
  const handleScrollToMessage = React.useCallback((id: string) => {
    const el = document.getElementById(`msg-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("bg-primary/25", "dark:bg-primary/35", "transition-all", "duration-500");
      setTimeout(() => {
        el.classList.remove("bg-primary/25", "dark:bg-primary/35");
      }, 1500);
    } else {
      toast.info("Original message was deleted or is not loaded yet.");
    }
  }, []);

  // Filter out messages deleted for me locally
  const visibleMessages = React.useMemo(() => {
    return messages.filter((m) => !m.deletedBy?.includes(myUid));
  }, [messages, myUid]);

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="scrollbar-thin flex-1 overflow-y-auto overscroll-contain px-3 py-2 sm:px-6"
    >
      {hasMore && (
        <div className="flex justify-center py-2">
          <Loader2 className="h-4 w-4 animate-spin text-subtext" />
        </div>
      )}

      {visibleMessages.map((m, i) => {
        const prev = visibleMessages[i - 1];
        const next = visibleMessages[i + 1];
        const isMine = m.senderId === myUid;

        const showDivider = !prev || dayKey(prev.createdAt) !== dayKey(m.createdAt);

        const ms = m.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;
        const prevMs = prev?.createdAt?.toMillis() ?? 0;
        const nextMs = next?.createdAt?.toMillis() ?? Number.MAX_SAFE_INTEGER;

        const isGroupStart =
          !prev ||
          prev.senderId !== m.senderId ||
          ms - prevMs > GROUP_WINDOW_MS ||
          showDivider;
        const isGroupEnd =
          !next ||
          next.senderId !== m.senderId ||
          nextMs - ms > GROUP_WINDOW_MS ||
          dayKey(next.createdAt) !== dayKey(m.createdAt);

        return (
          <React.Fragment key={m.id}>
            {showDivider && (
              <DayDivider label={formatDayDivider(m.createdAt)} />
            )}
            {firstUnreadId === m.id && (
              <div 
                className="my-4 flex items-center justify-center gap-4 px-4 select-none animate-in fade-in duration-300"
                role="separator"
                aria-label="New messages start here"
              >
                <div className="h-px flex-1 bg-primary/20 dark:bg-primary/30" />
                <span className="rounded-full bg-primary/10 dark:bg-primary/20 px-3 py-1 text-[11px] font-semibold text-primary uppercase tracking-wider">
                  New Messages
                </span>
                <div className="h-px flex-1 bg-primary/20 dark:bg-primary/30" />
              </div>
            )}
            <div id={`msg-${m.id}`} className="rounded-lg transition-colors duration-300">
              <MessageBubble
                message={m}
                isMine={isMine}
                isGroupStart={isGroupStart}
                isGroupEnd={isGroupEnd}
                otherProfile={otherProfile}
                myUid={myUid}
                searchTerm={searchTerm}
                onScrollToMessage={handleScrollToMessage}
                onQuoteReply={onQuoteReply}
                onStartEdit={onStartEdit}
                onToggleReaction={onToggleReaction}
                onDeleteMessage={onDeleteMessage}
                onPinMessage={onPinMessage}
                onCancelUpload={onCancelUpload}
              />
            </div>
          </React.Fragment>
        );
      })}

      {otherTyping && <TypingIndicator />}
      <div ref={bottomRef} className="h-1" />
    </div>
  );
}
