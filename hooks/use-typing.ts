"use client";

import * as React from "react";
import {
  clearTyping,
  setTyping,
  subscribeToTyping,
} from "@/lib/firebase-chat";
import { useAuth } from "@/providers/AuthProvider";

/**
 * Typing indicator, both directions.
 * - Outgoing: `notifyTyping()` writes isTyping=true, debounced, and auto-clears
 *   3s after the last keystroke. We never write on every keystroke — only on
 *   the leading edge and when the state actually flips (batches Firestore).
 * - Incoming: `otherTyping` reflects the other participant's live state.
 */
export function useTyping(chatId: string | undefined, otherUid: string | undefined) {
  const { user } = useAuth();
  const [otherTyping, setOtherTyping] = React.useState(false);
  const isTypingRef = React.useRef(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  // incoming
  React.useEffect(() => {
    if (!chatId || !otherUid) return;
    setOtherTyping(false);
    return subscribeToTyping(chatId, otherUid, setOtherTyping);
  }, [chatId, otherUid]);

  const stop = React.useCallback(() => {
    if (!chatId || !user) return;
    isTypingRef.current = false;
    void clearTyping(chatId, user.uid);
  }, [chatId, user]);

  const notifyTyping = React.useCallback(() => {
    if (!chatId || !user) return;
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      void setTyping(chatId, user.uid, true);
    }
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(stop, 3000);
  }, [chatId, user, stop]);

  // cleanup on unmount / chat switch: clear our own typing state
  React.useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      if (isTypingRef.current && chatId && user) {
        isTypingRef.current = false;
        void clearTyping(chatId, user.uid);
      }
    };
  }, [chatId, user]);

  return { otherTyping, notifyTyping, stopTyping: stop };
}
