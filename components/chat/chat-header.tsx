"use client";

import Link from "next/link";
import { ArrowLeft, Search, Info, Phone } from "lucide-react";
import { initials } from "@/lib/utils";
import { formatLastSeen } from "@/lib/time";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { PublicProfile } from "@/types/chat";
import { useCall } from "@/hooks/use-call";

interface Props {
  profile: PublicProfile | null;
  otherTyping: boolean;
  chatId?: string;
  onSearchToggle?: () => void;
}

export function ChatHeader({ profile, otherTyping, chatId, onSearchToggle }: Props) {
  const { startCall, callState } = useCall();

  return (
    <header className="flex h-14 items-center gap-3 border-b border-border bg-surface px-3 sm:px-4 shrink-0">
      {/* mobile back to list */}
      <Link
        href="/chat"
        className="-ml-1 flex h-9 w-9 items-center justify-center rounded-full text-subtext transition-colors hover:bg-muted md:hidden focus-ring"
        aria-label="Back to chats"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>

      <div className="relative">
        <Avatar className="h-9 w-9">
          {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
          <AvatarFallback>{initials(profile?.displayName)}</AvatarFallback>
        </Avatar>
        {profile?.isOnline && (
          <span className="absolute -bottom-0 -right-0 h-2.5 w-2.5 rounded-full border-2 border-surface bg-primary" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-tight">
          {profile?.displayName ?? "…"}
        </p>
        <p className="truncate text-xs text-subtext">
          {otherTyping ? (
            <span className="text-primary">typing…</span>
          ) : profile?.isOnline ? (
            "online"
          ) : (
            formatLastSeen(profile?.lastSeen)
          )}
        </p>
      </div>

      <div className="flex items-center gap-1.5 select-none">
        {profile && (
          <button
            type="button"
            onClick={() => startCall(profile.uid, profile)}
            disabled={callState !== "idle"}
            className="flex h-9 w-9 items-center justify-center rounded-full text-subtext transition-colors hover:bg-muted focus-ring disabled:opacity-40"
            aria-label={`Call ${profile.displayName}`}
          >
            <Phone className="h-4.5 w-4.5" />
          </button>
        )}
        <button
          onClick={onSearchToggle}
          className="flex h-9 w-9 items-center justify-center rounded-full text-subtext transition-colors hover:bg-muted focus-ring"
          aria-label="Search inside chat"
        >
          <Search className="h-4.5 w-4.5" />
        </button>
        {chatId && (
          <Link
            href={`/chat/${chatId}/info`}
            className="flex h-9 w-9 items-center justify-center rounded-full text-subtext transition-colors hover:bg-muted focus-ring"
            aria-label={profile ? `View info for ${profile.displayName}` : "Conversation info"}
          >
            <Info className="h-4.5 w-4.5" />
          </Link>
        )}
      </div>
    </header>
  );
}
