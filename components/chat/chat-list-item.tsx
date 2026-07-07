"use client";

import * as React from "react";
import Link from "next/link";
import { cn, initials } from "@/lib/utils";
import { formatChatTimestamp } from "@/lib/time";
import { decryptMessage, DECRYPT_FAILED } from "@/lib/encryption";
import { useProfile } from "@/hooks/use-profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Chat } from "@/types/chat";

interface Props {
  chat: Chat;
  myUid: string;
  otherUid: string;
  active: boolean;
}

function ChatListItemImpl({ chat, myUid, otherUid, active }: Props) {
  const { profile } = useProfile(otherUid);
  const unread = chat.unread?.[myUid] ?? 0;

  const preview = React.useMemo(() => {
    const type = (chat as any).lastMessageType as string | null;
    if (type === "image") {
      const mine = chat.lastMessageSenderId === myUid;
      return mine ? "You: 📷 Photo" : "📷 Photo";
    }
    if (type === "file") {
      const mine = chat.lastMessageSenderId === myUid;
      return mine ? "You: 📁 File" : "📁 File";
    }
    if (!chat.lastMessage) return "No messages yet";
    const text = decryptMessage(chat.lastMessage);
    const body = text === DECRYPT_FAILED ? "Encrypted message" : text;
    const mine = chat.lastMessageSenderId === myUid;
    return mine ? `You: ${body}` : body;
  }, [chat.lastMessage, chat.lastMessageSenderId, chat.lastMessageType, myUid]);

  return (
    <Link
      href={`/chat/${chat.id}`}
      className={cn(
        "flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors focus-ring",
        active ? "bg-muted" : "hover:bg-muted/60"
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="h-11 w-11">
          {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
          <AvatarFallback>{initials(profile?.displayName)}</AvatarFallback>
        </Avatar>
        {profile?.isOnline && (
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-primary" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-sm font-medium text-foreground">
            {profile?.displayName ?? "…"}
          </p>
          <span
            className={cn(
              "shrink-0 text-[11px] tabular-nums",
              unread > 0 ? "text-primary" : "text-subtext"
            )}
          >
            {formatChatTimestamp(chat.lastMessageAt)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-[13px]",
              unread > 0 ? "text-foreground" : "text-subtext"
            )}
          >
            {preview}
          </p>
          {unread > 0 && (
            <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold tabular-nums text-primary-foreground">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export const ChatListItem = React.memo(ChatListItemImpl);
