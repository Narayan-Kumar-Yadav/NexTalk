"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, Check, UserPlus, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/providers/AuthProvider";
import { useSocial } from "@/providers/SocialProvider";
import { markNotificationsRead } from "@/lib/firebase-notifications";
import { useProfile } from "@/hooks/use-profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";
import { formatChatTimestamp } from "@/lib/time";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AppNotification, NotificationType } from "@/types/notification";

const META: Record<
  NotificationType,
  { icon: typeof UserPlus; tint: string; verb: (name: string) => string }
> = {
  request_received: {
    icon: UserPlus,
    tint: "bg-primary/15 text-primary",
    verb: (name) => `${name} sent you a connection request`,
  },
  request_accepted: {
    icon: Check,
    tint: "bg-primary/15 text-primary",
    verb: (name) => `${name} accepted your request`,
  },
  request_declined: {
    icon: X,
    tint: "bg-muted text-subtext",
    verb: (name) => `${name} declined your request`,
  },
};

export function NotificationDropdown({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const { notifications, unreadCount, loading } = useSocial();
  const [open, setOpen] = React.useState(false);

  // Auto-mark notifications as read shortly after opening the dropdown
  React.useEffect(() => {
    if (!open || !user || unreadCount === 0) return;
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;

    const t = setTimeout(() => {
      void markNotificationsRead(user.uid, unreadIds).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [open, user, notifications, unreadCount]);

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;
    const ids = notifications.filter((n) => !n.read).map((n) => n.id);
    if (ids.length === 0) return;
    try {
      await markNotificationsRead(user.uid, ids);
      toast.success("All marked as read.");
    } catch {
      toast.error("Could not update notifications.");
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="right"
        sideOffset={12}
        className="w-[320px] p-0 flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-surface/50">
          <span className="text-sm font-bold flex items-center gap-1.5">
            <Bell className="h-4 w-4 text-primary" />
            Notifications
          </span>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="text-xs font-semibold text-primary hover:underline focus-ring rounded"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="scrollbar-thin max-h-[300px] overflow-y-auto divide-y divide-border">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-subtext" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs font-medium text-foreground">All caught up</p>
              <p className="text-[11px] text-subtext mt-0.5">No notifications yet.</p>
            </div>
          ) : (
            notifications.slice(0, 10).map((notif) => (
              <DropdownNotificationItem
                key={notif.id}
                notification={notif}
                onSelect={() => setOpen(false)}
              />
            ))
          )}
        </div>

        <div className="border-t border-border bg-surface/50 p-2 text-center">
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="block w-full rounded-md py-1.5 text-center text-xs font-semibold text-subtext hover:bg-muted hover:text-foreground transition-colors focus-ring"
          >
            View all notifications
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DropdownNotificationItem({
  notification,
  onSelect,
}: {
  notification: AppNotification;
  onSelect: () => void;
}) {
  const { profile } = useProfile(notification.actorUid);
  const meta = META[notification.type];
  const Icon = meta.icon;
  const name = profile?.displayName ?? "Someone";

  const href =
    notification.type === "request_received"
      ? "/requests"
      : notification.type === "request_accepted" && notification.data.chatId
      ? `/chat/${notification.data.chatId}`
      : undefined;

  const content = (
    <div
      className={`flex items-start gap-3 p-3 transition-colors ${
        notification.read ? "bg-transparent" : "bg-primary/[0.03]"
      }`}
    >
      <div className="relative shrink-0">
        <Avatar className="h-8 w-8">
          {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
          <AvatarFallback className="text-[10px]">
            {initials(profile?.displayName)}
          </AvatarFallback>
        </Avatar>
        <span
          className={`absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full ring-2 ring-surface ${meta.tint}`}
        >
          <Icon className="h-2.5 w-2.5" />
        </span>
      </div>

      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-[12px] leading-snug">
          <span className="font-semibold text-foreground">{name}</span>
          <span className="text-foreground/80">
            {" "}
            {meta.verb(name).replace(name, "").trim()}
          </span>
        </p>
        <p className="text-[10px] text-subtext">
          {formatChatTimestamp(notification.createdAt)}
        </p>
      </div>

      {!notification.read && (
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary mt-1" />
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        onClick={onSelect}
        className="block hover:bg-muted/40 transition-colors focus-ring"
      >
        {content}
      </Link>
    );
  }

  return content;
}
