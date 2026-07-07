"use client";

import * as React from "react";
import {
  subscribeToIncomingRequests,
  subscribeToOutgoingRequests,
} from "@/lib/firebase-requests";
import { subscribeToNotifications } from "@/lib/firebase-notifications";
import { useAuth } from "@/providers/AuthProvider";
import type { ChatRequest } from "@/types/request";
import type { AppNotification } from "@/types/notification";

interface SocialContextValue {
  incoming: ChatRequest[];
  outgoing: ChatRequest[];
  notifications: AppNotification[];
  /** incoming requests count — drives the Requests badge */
  requestCount: number;
  /** unread notifications count — drives the Notifications badge */
  unreadCount: number;
  loading: boolean;
}

const SocialContext = React.createContext<SocialContextValue | undefined>(
  undefined
);

/**
 * One listener each for incoming requests, outgoing requests and the
 * notification feed — mounted once for the whole authed app. Nav badges and
 * the Requests / Notifications pages all read from here, so we never open
 * duplicate snapshots for the same data (keeps Firestore reads minimal).
 */
export function SocialProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [incoming, setIncoming] = React.useState<ChatRequest[]>([]);
  const [outgoing, setOutgoing] = React.useState<ChatRequest[]>([]);
  const [notifications, setNotifications] = React.useState<AppNotification[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!user) {
      setIncoming([]);
      setOutgoing([]);
      setNotifications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    let settled = 0;
    const settle = () => {
      settled += 1;
      if (settled >= 3) setLoading(false);
    };

    const unsubIn = subscribeToIncomingRequests(user.uid, (r) => {
      setIncoming(r);
      settle();
    });
    const unsubOut = subscribeToOutgoingRequests(user.uid, (r) => {
      setOutgoing(r);
      settle();
    });
    const unsubNotif = subscribeToNotifications(user.uid, (n) => {
      setNotifications(n);
      settle();
    });

    return () => {
      unsubIn();
      unsubOut();
      unsubNotif();
    };
  }, [user]);

  const value = React.useMemo<SocialContextValue>(
    () => ({
      incoming,
      outgoing,
      notifications,
      requestCount: incoming.length,
      unreadCount: notifications.filter((n) => !n.read).length,
      loading,
    }),
    [incoming, outgoing, notifications, loading]
  );

  return (
    <SocialContext.Provider value={value}>{children}</SocialContext.Provider>
  );
}

export function useSocial() {
  const value = React.useContext(SocialContext);
  if (!value) throw new Error("useSocial must be used inside SocialProvider");
  return value;
}
