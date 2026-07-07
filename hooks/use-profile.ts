"use client";

import * as React from "react";
import { subscribeToProfile } from "@/lib/firebase-chat";
import type { PublicProfile } from "@/types/chat";

/** Live public profile for a uid (presence, avatar, display name). */
export function useProfile(uid: string | undefined) {
  const [profile, setProfile] = React.useState<PublicProfile | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!uid) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeToProfile(uid, (next) => {
      setProfile(next);
      setLoading(false);
    });
    return unsub;
  }, [uid]);

  return { profile, loading };
}
