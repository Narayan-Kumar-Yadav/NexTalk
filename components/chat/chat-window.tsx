"use client";

import * as React from "react";
import { toast } from "sonner";
import { Search, X, ChevronUp, ChevronDown, UploadCloud, Loader2, MessageSquareCode, ShieldCheck } from "lucide-react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import { useMessages } from "@/hooks/use-messages";
import { useTyping } from "@/hooks/use-typing";
import { useProfile } from "@/hooks/use-profile";
import { activeStorageProvider, type StorageUploadTask } from "@/lib/storage-provider";
import {
  chatIdFor,
  sendMessage,
  sendTextMessage,
  editMessage,
  deleteMessageForMe,
  deleteMessageForEveryone,
  pinMessage,
  unpinMessage,
  toggleReaction,
} from "@/lib/firebase-chat";
import { ChatHeader } from "@/components/chat/chat-header";
import { MessageList } from "@/components/chat/message-list";
import { MessageComposer } from "@/components/chat/message-composer";
import { MessageListSkeleton } from "@/components/chat/chat-skeletons";
import type { ChatMessage, Chat } from "@/types/chat";


interface UploadingTask {
  fileName: string;
  progress: number;
  file: File;
  type: "image" | "file";
  error?: boolean;
}

export function ChatWindow({ chatId }: { chatId: string }) {
  const { user } = useAuth();
  const myUid = user?.uid ?? "";

  const otherUid = React.useMemo(() => {
    const parts = chatId.split("__");
    return parts.find((p) => p !== myUid) ?? parts[0];
  }, [chatId, myUid]);

  const { profile } = useProfile(otherUid);
  const { messages, loading, hasMore, loadMore, markChatSeen } = useMessages(
    chatId,
    otherUid
  );
  const { otherTyping, notifyTyping, stopTyping } = useTyping(chatId, otherUid);

  // States for Loop 4
  const [chatDoc, setChatDoc] = React.useState<Chat | null>(null);
  const [replyTo, setReplyTo] = React.useState<ChatMessage | null>(null);
  const [editingMessage, setEditingMessage] = React.useState<ChatMessage | null>(null);
  const [searchActive, setSearchActive] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [activeMatchIndex, setActiveMatchIndex] = React.useState(0);
  const [totalMatches, setTotalMatches] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);
  const [uploads, setUploads] = React.useState<Record<string, UploadingTask>>({});

  const activeUploads = React.useRef<Record<string, StorageUploadTask>>({});

  const isMember = React.useMemo(
    () => !!myUid && !!otherUid && chatIdFor(myUid, otherUid) === chatId,
    [myUid, otherUid, chatId]
  );

  // Subscribe to Chat document for pinning updates
  React.useEffect(() => {
    if (!chatId) return;
    const unsub = onSnapshot(
      doc(db, "chats", chatId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setChatDoc({
            id: snap.id,
            participants: data.participants ?? [],
            lastMessage: data.lastMessage ?? null,
            lastMessageType: data.lastMessageType ?? null,
            lastMessageSenderId: data.lastMessageSenderId ?? null,
            lastMessageAt: data.lastMessageAt ?? null,
            updatedAt: data.updatedAt ?? null,
            unread: data.unread ?? {},
            pinnedMessageId: data.pinnedMessageId ?? null,
            pinnedMessageText: data.pinnedMessageText ?? null,
            pinnedMessageSenderName: data.pinnedMessageSenderName ?? null,
          });
        }
      },
      (err) => console.warn("Chat document listener error:", err)
    );
    return unsub;
  }, [chatId]);

  // Clean up any remaining uploads on unmount
  React.useEffect(() => {
    return () => {
      Object.values(activeUploads.current).forEach((task) => task.cancel());
    };
  }, []);

  const startUpload = React.useCallback(
    (file: File, type: "image" | "file") => {
      if (!myUid || !otherUid) return;
      const tempId = `upload_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      setUploads((prev) => ({
        ...prev,
        [tempId]: { fileName: file.name, progress: 0, file, type },
      }));

      const callbacks = {
        onProgress: (pct: number) => {
          setUploads((prev) => {
            if (!prev[tempId]) return prev;
            return {
              ...prev,
              [tempId]: { ...prev[tempId], progress: pct },
            };
          });
        },
        onError: (err: any) => {
          console.error("Upload failed:", err);
          toast.error(`Failed to upload ${file.name}`);
          setUploads((prev) => {
            if (!prev[tempId]) return prev;
            return {
              ...prev,
              [tempId]: { ...prev[tempId], error: true },
            };
          });
          delete activeUploads.current[tempId];
        },
        onComplete: async (downloadUrl: string) => {
          try {
            await sendMessage({
              chatId,
              senderId: myUid,
              receiverId: otherUid,
              text: file.name,
              messageType: type,
              mediaUrl: downloadUrl,
              mediaName: file.name,
              mediaSize: file.size,
            });
          } catch {
            toast.error("Upload registered but failed to send message.");
          }
          setUploads((prev) => {
            const next = { ...prev };
            delete next[tempId];
            return next;
          });
          delete activeUploads.current[tempId];
        },
      };

      const task = activeStorageProvider.uploadFile(chatId, file, type, callbacks);
      activeUploads.current[tempId] = task;
    },
    [chatId, myUid, otherUid]
  );

  const handleCancelUpload = React.useCallback((id: string) => {
    const task = activeUploads.current[id];
    if (task) {
      task.cancel();
    }
    setUploads((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    delete activeUploads.current[id];
  }, []);

  const handleSend = React.useCallback(
    async (
      text: string,
      options?: {
        replyTo?: { id: string; text: string; senderName: string } | null;
        file?: File | null;
      }
    ) => {
      if (!myUid || !otherUid) return;
      stopTyping();

      if (options?.file) {
        startUpload(options.file, options.file.type.startsWith("image/") ? "image" : "file");
        if (text.trim()) {
          // Send caption as a separate text message
          await sendTextMessage({
            chatId,
            senderId: myUid,
            receiverId: otherUid,
            text: text.trim(),
          }).catch(() => toast.error("Failed to send caption."));
        }
      } else {
        await sendMessage({
          chatId,
          senderId: myUid,
          receiverId: otherUid,
          text: text.trim(),
          replyToId: options?.replyTo?.id ?? null,
          replyToText: options?.replyTo?.text ?? null,
          replyToSenderName: options?.replyTo?.senderName ?? null,
        }).catch(() => toast.error("Message failed to send. Try again."));
      }
    },
    [chatId, myUid, otherUid, stopTyping, startUpload]
  );

  const handleSaveEdit = React.useCallback(
    (messageId: string, newText: string) => {
      editMessage(chatId, messageId, newText).catch(() =>
        toast.error("Failed to save changes.")
      );
    },
    [chatId]
  );

  const handleDeleteMessage = React.useCallback(
    (messageId: string, everyone: boolean) => {
      const promise = everyone
        ? deleteMessageForEveryone(chatId, messageId)
        : deleteMessageForMe(chatId, messageId, myUid);

      promise.catch(() => toast.error("Failed to delete message."));
    },
    [chatId, myUid]
  );

  const handlePinMessage = React.useCallback(
    (messageId: string, text: string, senderName: string) => {
      pinMessage(chatId, messageId, text, senderName)
        .then(() => toast.success("Message pinned."))
        .catch(() => toast.error("Failed to pin message."));
    },
    [chatId]
  );

  const handleToggleReaction = React.useCallback(
    (messageId: string, emoji: string) => {
      toggleReaction(chatId, messageId, emoji, myUid).catch(() =>
        toast.error("Reaction failed to post.")
      );
    },
    [chatId, myUid]
  );

  // Drag & Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    toast.info("This website is still under development. Media uploads are temporarily disabled.");
  };

  // Inject uploading placeholders into the visible messages list
  const combinedMessages = React.useMemo(() => {
    const placeholders = Object.entries(uploads).map(([id, task]) => {
      return {
        id,
        chatId,
        senderId: myUid,
        receiverId: otherUid,
        cipherText: task.fileName,
        messageType: task.type,
        createdAt: null,
        deliveredAt: null,
        seenAt: null,
        pending: true,
        uploadProgress: task.progress,
        uploadError: task.error,
        mediaName: task.fileName,
        mediaSize: task.file.size,
      } as ChatMessage;
    });

    return [...messages, ...placeholders];
  }, [messages, uploads, chatId, myUid, otherUid]);

  if (!isMember) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-subtext">
        This conversation isn&apos;t available.
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="fixed inset-0 z-30 flex h-dvh min-w-0 flex-col bg-background md:static md:z-auto md:h-full md:flex-1 relative overflow-hidden"
    >
      {/* Drag & Drop Overlay */}
      {isDragging && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-40 flex flex-col items-center justify-center border-4 border-dashed border-primary/40 m-4 rounded-2xl pointer-events-none select-none animate-in fade-in zoom-in-95 duration-150">
          <UploadCloud className="h-14 w-14 text-primary animate-bounce mb-3" />
          <p className="text-lg font-bold text-foreground">Drop files here</p>
          <p className="text-xs text-subtext mt-1">Images up to 10MB. Files up to 25MB.</p>
        </div>
      )}

      {/* Header */}
      <ChatHeader
        profile={profile}
        otherTyping={otherTyping}
        chatId={chatId}
        onSearchToggle={() => setSearchActive(!searchActive)}
      />

      {/* Pinned Banner */}
      {chatDoc?.pinnedMessageId && (
        <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5 text-xs select-none z-10 animate-in slide-in-from-top-2 duration-200">
          <div
            onClick={() => {
              const el = document.getElementById(`msg-${chatDoc.pinnedMessageId}`);
              if (el) {
                el.scrollIntoView({ behavior: "smooth", block: "center" });
                el.classList.add("bg-primary/20", "dark:bg-primary/30", "transition-all", "duration-500");
                setTimeout(() => {
                  el.classList.remove("bg-primary/20", "dark:bg-primary/30");
                }, 1500);
              } else {
                toast.info("Original pinned message is not loaded in view yet.");
              }
            }}
            className="min-w-0 flex-1 border-l-2 border-primary pl-3 cursor-pointer hover:opacity-85"
          >
            <p className="font-semibold text-primary">Pinned Message</p>
            <p className="truncate text-subtext mt-0.5">
              <span className="font-medium text-foreground">{chatDoc.pinnedMessageSenderName}: </span>
              {chatDoc.pinnedMessageText}
            </p>
          </div>
          <button
            onClick={() => {
              unpinMessage(chatId).catch(() => toast.error("Failed to unpin message."));
            }}
            className="p-1.5 hover:bg-muted rounded-full text-subtext hover:text-foreground transition ml-2"
            aria-label="Unpin message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search Bar inside Chat */}
      {searchActive && (
        <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-2.5 text-xs gap-3 z-10 animate-in slide-in-from-top-2 duration-150 select-none">
          <div className="flex items-center gap-2.5 flex-1 border border-border bg-background rounded-lg px-3 py-1.5 focus-within:border-primary/50">
            <Search className="h-4 w-4 text-subtext" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setActiveMatchIndex(0);
              }}
              placeholder="Search inside chat..."
              className="w-full bg-transparent outline-none text-xs text-foreground placeholder:text-subtext/75"
              autoFocus
            />
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setTotalMatches(0);
                }}
                className="text-subtext hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-subtext font-medium shrink-0">
            {totalMatches > 0 ? (
              <span className="tabular-nums">
                {activeMatchIndex + 1} of {totalMatches}
              </span>
            ) : (
              <span>No results</span>
            )}

            <div className="flex items-center gap-0.5 border border-border rounded-md bg-background overflow-hidden">
              <button
                onClick={() => {
                  setActiveMatchIndex((prev) => (prev > 0 ? prev - 1 : totalMatches - 1));
                }}
                disabled={totalMatches === 0}
                className="p-1.5 hover:bg-muted disabled:opacity-40 transition"
                aria-label="Previous match"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                onClick={() => {
                  setActiveMatchIndex((prev) => (prev < totalMatches - 1 ? prev + 1 : 0));
                }}
                disabled={totalMatches === 0}
                className="p-1.5 hover:bg-muted disabled:opacity-40 transition"
                aria-label="Next match"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={() => {
                setSearchActive(false);
                setSearchTerm("");
                setTotalMatches(0);
              }}
              className="text-subtext hover:text-foreground font-semibold px-1"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Message List */}
      {loading ? (
        <MessageListSkeleton />
      ) : combinedMessages.length === 0 ? (
        <ConversationEmptyState name={profile?.displayName} />
      ) : (
        <MessageList
          key={chatId}
          messages={combinedMessages}
          myUid={myUid}
          otherProfile={profile}
          otherTyping={otherTyping}
          hasMore={hasMore}
          loadMore={loadMore}
          onSeen={markChatSeen}
          searchTerm={searchTerm}
          activeMatchIndex={activeMatchIndex}
          onTotalMatchesChange={setTotalMatches}
          onQuoteReply={setReplyTo}
          onStartEdit={setEditingMessage}
          onToggleReaction={handleToggleReaction}
          onDeleteMessage={handleDeleteMessage}
          onPinMessage={handlePinMessage}
          onCancelUpload={handleCancelUpload}
        />
      )}

      {/* Composer */}
      <MessageComposer
        onSend={handleSend}
        onTyping={notifyTyping}
        onStopTyping={stopTyping}
        myUid={myUid}
        otherParticipantName={profile?.displayName}
        replyTo={replyTo}
        onClearReply={() => setReplyTo(null)}
        editingMessage={editingMessage}
        onCancelEdit={() => setEditingMessage(null)}
        onSaveEdit={handleSaveEdit}
        disabled={loading}
      />
    </div>
  );
}

function ConversationEmptyState({ name }: { name?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 text-center select-none animate-in fade-in slide-in-from-bottom-3 duration-300">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-inner">
        <MessageSquareCode className="h-7 w-7" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">
        Conversation with {name || "User"}
      </h3>
      <p className="max-w-[280px] text-xs leading-relaxed text-subtext mt-1.5">
        Say hello! Messages in NexTalk are end-to-end encrypted before leaving your device.
      </p>
      <div className="mt-4 flex items-center gap-1.5 rounded-full bg-muted/60 px-3 py-1 text-[10px] font-medium text-subtext border border-border/40">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
        End-to-End Encrypted
      </div>
    </div>
  );
}
