"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AtSign, Check, X } from "lucide-react";
import { toast } from "sonner";
import { cn, initials } from "@/lib/utils";
import { formatChatTimestamp } from "@/lib/time";
import { useProfile } from "@/hooks/use-profile";
import { useAuth } from "@/providers/AuthProvider";
import {
  acceptChatRequest,
  cancelChatRequest,
  declineChatRequest,
} from "@/lib/firebase-requests";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ChatRequest } from "@/types/request";

interface Props {
  request: ChatRequest;
  variant: "incoming" | "outgoing";
}

export function RequestCard({ request, variant }: Props) {
  const router = useRouter();
  const { user } = useAuth();
  const otherUid = variant === "incoming" ? request.fromUid : request.toUid;
  const { profile, loading } = useProfile(otherUid);
  const [busy, setBusy] = React.useState<"accept" | "decline" | "cancel" | null>(
    null
  );

  const accept = async () => {
    if (!user) return;
    setBusy("accept");
    try {
      const chatId = await acceptChatRequest(request, user.uid);
      toast.success(`You're connected with ${profile?.displayName ?? "them"}.`);
      router.push(`/chat/${chatId}`);
    } catch {
      toast.error("Couldn't accept the request. Try again.");
      setBusy(null);
    }
  };

  const decline = async () => {
    setBusy("decline");
    try {
      await declineChatRequest(request);
    } catch {
      toast.error("Couldn't decline the request.");
      setBusy(null);
    }
  };

  const cancel = async () => {
    setBusy("cancel");
    try {
      await cancelChatRequest(request.id);
    } catch {
      toast.error("Couldn't cancel the request.");
      setBusy(null);
    }
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 sm:p-3.5">
      <Avatar className="h-11 w-11 shrink-0">
        {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
        <AvatarFallback>{initials(profile?.displayName)}</AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        {loading ? (
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        ) : (
          <>
            <p className="truncate text-sm font-medium">
              {profile?.displayName ?? "NexTalk user"}
            </p>
            <p className="flex items-center truncate text-xs text-subtext">
              <AtSign className="mr-0.5 h-3 w-3" />
              {profile?.username ?? "unknown"}
              <span className="mx-1.5">·</span>
              {formatChatTimestamp(request.createdAt)}
            </p>
            {request.intro && (
              <p className="mt-1 line-clamp-2 text-[13px] text-foreground/80">
                “{request.intro}”
              </p>
            )}
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {variant === "incoming" ? (
          <>
            <Button
              size="sm"
              onClick={accept}
              loading={busy === "accept"}
              disabled={!!busy}
            >
              {busy !== "accept" && <Check />}
              Accept
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-subtext hover:text-destructive"
              onClick={decline}
              loading={busy === "decline"}
              disabled={!!busy}
              aria-label="Decline"
            >
              {busy !== "decline" && <X />}
            </Button>
          </>
        ) : (
          <>
            <span
              className={cn(
                "hidden rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-subtext sm:inline"
              )}
            >
              Requested
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={cancel}
              loading={busy === "cancel"}
              disabled={!!busy}
            >
              Cancel
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
