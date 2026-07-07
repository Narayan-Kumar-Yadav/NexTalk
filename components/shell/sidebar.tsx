"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { Search, SquarePen, MessageSquarePlus } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { NewChatDialog } from "@/components/chat/new-chat-dialog";
import { ChatListItem } from "@/components/chat/chat-list-item";
import { ChatListSkeleton } from "@/components/chat/chat-skeletons";
import { useAuth } from "@/providers/AuthProvider";
import { useChats } from "@/hooks/use-chats";
import { otherParticipant } from "@/lib/firebase-chat";

/**
 * Chats column: logo → search → live chat list.
 * Account + theme now live in the nav rail / bottom nav, so this stays focused
 * purely on conversations. On mobile it's the full screen; selecting a chat
 * routes to /chat/{id} which overlays. On desktop it's pinned beside the window.
 */
export function Sidebar() {
  const { user } = useAuth();
  const { chats, loading } = useChats();
  const params = useParams<{ chatId?: string }>();
  const activeChatId = params?.chatId;
  const [searchOpen, setSearchOpen] = React.useState(false);

  return (
    <aside className="flex h-full w-full flex-col bg-surface md:w-[340px] md:min-w-[340px] md:border-r md:border-border">
      <div className="flex items-center justify-between px-4 pb-3 pt-4 md:pt-5">
        <Logo href="/chat" />
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-subtext hover:text-foreground"
          aria-label="New chat"
          onClick={() => setSearchOpen(true)}
        >
          <SquarePen />
        </Button>
      </div>

      {/* search opens the people finder */}
      <div className="px-4 pb-2">
        <button
          onClick={() => setSearchOpen(true)}
          className="flex h-9 w-full items-center gap-2.5 rounded-md border border-transparent bg-muted/60 px-3 text-sm text-subtext transition-colors hover:bg-muted focus-ring"
        >
          <Search className="h-4 w-4" />
          Search by username
        </button>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 py-1">
        {loading ? (
          <ChatListSkeleton />
        ) : chats.length === 0 ? (
          <EmptyChatList onStart={() => setSearchOpen(true)} />
        ) : (
          <div className="space-y-0.5">
            {chats.map((chat) => {
              const otherUid = otherParticipant(chat, user?.uid ?? "");
              if (!otherUid) return null;
              return (
                <ChatListItem
                  key={chat.id}
                  chat={chat}
                  myUid={user?.uid ?? ""}
                  otherUid={otherUid}
                  active={chat.id === activeChatId}
                />
              );
            })}
          </div>
        )}
      </div>

      <NewChatDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        chats={chats}
      />
    </aside>
  );
}

function EmptyChatList({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 pb-16 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted">
        <MessageSquarePlus className="h-5 w-5 text-subtext" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">No chats yet</p>
        <p className="text-xs leading-relaxed text-subtext">
          Find someone by their @username to start your first conversation.
        </p>
      </div>
      <Button size="sm" variant="secondary" onClick={onStart} className="mt-1">
        Start a chat
      </Button>
    </div>
  );
}
