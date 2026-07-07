"use client";

import * as React from "react";
import { subscribeToChats } from "@/lib/firebase-chat";
import { useAuth } from "@/providers/AuthProvider";
import type { Chat } from "@/types/chat";

/** Live, activity-sorted list of the current user's chats. */
export function useChats() {
  const { user } = useAuth();
  const [chats, setChats] = React.useState<Chat[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!user) return;
    setLoading(true);
    const unsub = subscribeToChats(user.uid, (next) => {
      setChats(next);
      setLoading(false);
    });
    return unsub;
  }, [user]);

  return { chats, loading };
}
