"use client";

import * as React from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/providers/AuthProvider";
import { useSocial } from "@/providers/SocialProvider";
import { markNotificationsRead } from "@/lib/firebase-notifications";
import { SectionShell } from "@/components/shell/section-shell";
import { NotificationItem } from "@/components/notifications/notification-item";
import { Button } from "@/components/ui/button";

export function NotificationsPanel() {
  const { user } = useAuth();
  const { notifications, unreadCount, loading } = useSocial();

  // Auto-mark the currently-loaded notifications as read shortly after the feed
  // is viewed — one batched write, and only for what's on screen.
  React.useEffect(() => {
    if (!user || unreadCount === 0) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    const t = setTimeout(() => {
      void markNotificationsRead(user.uid, unreadIds).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, notifications]);

  const markAll = async () => {
    if (!user) return;
    const ids = notifications.filter((n) => !n.read).map((n) => n.id);
    try {
      await markNotificationsRead(user.uid, ids);
    } catch {
      toast.error("Couldn't update notifications.");
    }
  };

  return (
    <SectionShell
      title="Notifications"
      description="Requests, acceptances and account activity."
      action={
        unreadCount > 0 ? (
          <Button variant="ghost" size="sm" onClick={markAll}>
            Mark all read
          </Button>
        ) : undefined
      }
    >
      {loading ? (
        <p className="py-10 text-center text-sm text-subtext">Loading…</p>
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-14 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
            <Bell className="h-5 w-5 text-subtext" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-medium">You&apos;re all caught up</p>
            <p className="max-w-[260px] text-xs leading-relaxed text-subtext">
              New requests and activity will appear here.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <NotificationItem key={n.id} notification={n} />
          ))}
        </div>
      )}
    </SectionShell>
  );
}
