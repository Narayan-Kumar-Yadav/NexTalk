"use client";

import Link from "next/link";
import { Check, UserPlus, X } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { formatChatTimestamp } from "@/lib/time";
import { useProfile } from "@/hooks/use-profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { AppNotification, NotificationType } from "@/types/notification";

/** Per-type presentation. Adding a new NotificationType = one entry here. */
const META: Record<
  NotificationType,
  { icon: typeof UserPlus; tint: string; verb: (name: string) => string; href?: (n: AppNotification) => string }
> = {
  request_received: {
    icon: UserPlus,
    tint: "bg-primary/15 text-primary",
    verb: (name) => `${name} sent you a connection request`,
    href: () => "/requests",
  },
  request_accepted: {
    icon: Check,
    tint: "bg-primary/15 text-primary",
    verb: (name) => `${name} accepted your request`,
    href: (n) => (n.data.chatId ? `/chat/${n.data.chatId}` : "/chat"),
  },
  request_declined: {
    icon: X,
    tint: "bg-muted text-subtext",
    verb: (name) => `${name} declined your request`,
  },
};

export function NotificationItem({ notification }: { notification: AppNotification }) {
  const { profile } = useProfile(notification.actorUid);
  const meta = META[notification.type];
  const Icon = meta.icon;
  const name = profile?.displayName ?? "Someone";
  const href = meta.href?.(notification);

  const body = (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border px-3 py-3 transition-colors sm:px-3.5",
        notification.read
          ? "border-border bg-surface"
          : "border-primary/25 bg-primary/[0.04]"
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="h-10 w-10">
          {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
          <AvatarFallback>{initials(profile?.displayName)}</AvatarFallback>
        </Avatar>
        <span
          className={cn(
            "absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-surface",
            meta.tint
          )}
        >
          <Icon className="h-3 w-3" />
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] leading-snug">
          <span className="font-medium">{name}</span>
          <span className="text-foreground/80">
            {" "}
            {meta.verb(name).replace(name, "").trim()}
          </span>
        </p>
        <p className="mt-0.5 text-[11px] text-subtext">
          {formatChatTimestamp(notification.createdAt)}
        </p>
      </div>

      {!notification.read && (
        <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />
      )}
    </div>
  );

  return href ? (
    <Link href={href} className="block focus-ring rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}
