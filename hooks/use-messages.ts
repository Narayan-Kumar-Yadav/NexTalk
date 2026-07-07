"use client";

import * as React from "react";
import {
  markDelivered,
  markSeen,
  subscribeToMessages,
} from "@/lib/firebase-chat";
import { useAuth } from "@/providers/AuthProvider";
import type { ChatMessage } from "@/types/chat";

const PAGE = 25;

/**
 * Live messages for a chat with incremental pagination. We grow the listener
 * window by PAGE each time the user scrolls to the top, so a single onSnapshot
 * always covers the visible history (no offset cursors to reconcile).
 */
export function useMessages(chatId: string | undefined, otherUid?: string) {
  const { user } = useAuth();
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [limit, setLimit] = React.useState(PAGE);
  const [loading, setLoading] = React.useState(true);
  const [hasMore, setHasMore] = React.useState(false);

  // Reset the window whenever the chat changes.
  React.useEffect(() => {
    setLimit(PAGE);
    setMessages([]);
    setLoading(true);
  }, [chatId]);

  React.useEffect(() => {
    if (!chatId) return;
    const unsub = subscribeToMessages(chatId, limit, (next) => {
      setMessages(next);
      setHasMore(next.length >= limit);
      setLoading(false);
    });
    return unsub;
  }, [chatId, limit]);

  // Receiver-side receipts: mark delivered as soon as messages arrive.
  React.useEffect(() => {
    if (!chatId || !user) return;
    const hasIncoming = messages.some(
      (m) => m.receiverId === user.uid && !m.deliveredAt
    );
    if (hasIncoming) void markDelivered(chatId, user.uid);
  }, [chatId, user, messages]);

  const loadMore = React.useCallback(() => {
    if (hasMore) setLimit((l) => l + PAGE);
  }, [hasMore]);

  const markChatSeen = React.useCallback(() => {
    if (chatId && user) void markSeen(chatId, user.uid);
  }, [chatId, user]);

  return { messages, loading, hasMore, loadMore, markChatSeen };
}
