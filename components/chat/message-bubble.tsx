"use client";

import * as React from "react";
import { Download, FileIcon, Loader2, MoreHorizontal, Reply, Edit3, Trash2, Pin, Smile, X } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { formatTime } from "@/lib/time";
import { decryptMessage, DECRYPT_FAILED } from "@/lib/encryption";
import { MessageTicks } from "@/components/chat/message-ticks";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MediaViewer } from "@/components/chat/media-viewer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import type { ChatMessage, PublicProfile } from "@/types/chat";

interface Props {
  message: ChatMessage;
  isMine: boolean;
  isGroupStart: boolean;
  isGroupEnd: boolean;
  otherProfile: PublicProfile | null;
  myUid?: string;
  searchTerm?: string;
  onScrollToMessage?: (id: string) => void;
  onQuoteReply?: (message: ChatMessage) => void;
  onStartEdit?: (message: ChatMessage) => void;
  onToggleReaction?: (messageId: string, emoji: string) => void;
  onDeleteMessage?: (messageId: string, everyone: boolean) => void;
  onPinMessage?: (messageId: string, text: string, senderName: string) => void;
  onCancelUpload?: (id: string) => void;
}

const URL_REGEX = /(https?:\/\/[^\s]+)/gi;

interface LinkPreviewData {
  title: string | null;
  description: string | null;
  image: string | null;
  domain: string;
}

function HighlightedText({ text, search }: { text: string; search?: string }) {
  if (!search || !search.trim()) return <>{text}</>;
  const term = search.trim();
  const parts = text.split(new RegExp(`(${term.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&")})`, "gi"));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === term.toLowerCase() ? (
          <mark key={i} className="bg-yellow-300 dark:bg-yellow-600 text-black px-0.5 rounded">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
}

function MessageBubbleImpl({
  message,
  isMine,
  isGroupStart,
  isGroupEnd,
  otherProfile,
  myUid = "",
  searchTerm = "",
  onScrollToMessage,
  onQuoteReply,
  onStartEdit,
  onToggleReaction,
  onDeleteMessage,
  onPinMessage,
  onCancelUpload,
}: Props) {
  const [loadingImage, setLoadingImage] = React.useState(true);
  const [viewerOpen, setViewerOpen] = React.useState(false);
  const [preview, setPreview] = React.useState<LinkPreviewData | null>(null);

  const text = React.useMemo(() => {
    if (message.messageType === "image" || message.messageType === "file") {
      return message.cipherText;
    }
    return decryptMessage(message.cipherText);
  }, [message.cipherText, message.messageType]);

  const failed = text === DECRYPT_FAILED;

  // Link Preview Fetching
  React.useEffect(() => {
    if (message.messageType !== "text" || message.deletedForEveryone || failed) return;
    const match = text.match(URL_REGEX);
    if (!match) return;
    const url = match[0];
    const cacheKey = `lp_${url}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      try {
        setPreview(JSON.parse(cached));
        return;
      } catch {}
    }

    let cancelled = false;
    fetch(`/api/link-preview?url=${encodeURIComponent(url)}`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        if (data && !data.error) {
          setPreview(data);
          sessionStorage.setItem(cacheKey, JSON.stringify(data));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [text, message.messageType, message.deletedForEveryone, failed]);

  const handleDownload = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!message.mediaUrl) return;
    try {
      const response = await fetch(message.mediaUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = message.mediaName || "download";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      window.open(message.mediaUrl, "_blank");
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const hasReactions = message.reactions && Object.keys(message.reactions).length > 0;

  return (
    <div
      className={cn(
        "flex w-full items-end gap-1.5",
        isMine ? "flex-row-reverse justify-start" : "flex-row justify-start",
        isGroupStart ? "mt-2.5" : "mt-0.5"
      )}
      role="group"
      aria-label={`Message from ${isMine ? "you" : (otherProfile?.displayName || "user")}${
        message.createdAt ? ` at ${formatTime(message.createdAt)}` : ""
      }`}
    >
      {/* 1. Avatar Spacer for Alignment */}
      {!isMine && (
        <div className="w-7 h-7 shrink-0 select-none">
          {isGroupEnd && otherProfile ? (
            <Avatar className="h-7 w-7 border border-border">
              {otherProfile.photoURL && <AvatarImage src={otherProfile.photoURL} alt="" />}
              <AvatarFallback className="text-[10px] bg-muted">{initials(otherProfile.displayName)}</AvatarFallback>
            </Avatar>
          ) : null}
        </div>
      )}

      {/* 2. Message Bubble Card */}
      <div className="flex flex-col max-w-[76%] sm:max-w-[65%] group/bubble relative">
        <div
          className={cn(
            "relative px-3.5 py-2 text-[14.5px] leading-relaxed",
            "font-chat break-words",
            isMine
              ? "bg-primary text-primary-foreground rounded-2xl rounded-br-sm"
              : "bg-muted text-foreground rounded-2xl rounded-bl-sm",
            isMine && !isGroupEnd && "rounded-br-2xl",
            !isMine && !isGroupEnd && "rounded-bl-2xl",
            message.deletedForEveryone && "opacity-80 italic"
          )}
        >
          {/* A. Quoted Reply Box */}
          {message.replyToId && !message.deletedForEveryone && (
            <div
              onClick={() => onScrollToMessage?.(message.replyToId!)}
              className={cn(
                "mb-2 cursor-pointer rounded-lg border-l-2 px-2.5 py-1 text-[11px] leading-normal transition select-none",
                isMine
                  ? "border-primary-foreground/50 bg-white/10 hover:bg-white/15"
                  : "border-primary/50 bg-background/50 hover:bg-background/80"
              )}
            >
              <p className={cn("font-bold", isMine ? "text-primary-foreground" : "text-primary")}>
                {message.replyToSenderName}
              </p>
              <p className="truncate opacity-95 mt-0.5">{message.replyToText}</p>
            </div>
          )}

          {/* B. Media / Content Types */}
          {message.deletedForEveryone ? (
            <span className="text-[13px] opacity-75">This message was deleted.</span>
          ) : message.uploadProgress !== undefined ? (
            <div className="flex items-center gap-3 py-1 text-xs select-none max-w-[280px]">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 relative">
                {message.uploadError ? (
                  <X className="h-4.5 w-4.5 text-destructive animate-pulse" />
                ) : (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold opacity-90">{message.mediaName || "Uploading..."}</p>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <div className="flex-1 bg-white/20 rounded-full h-1 overflow-hidden">
                    <div className="bg-primary-foreground h-full transition-all duration-200" style={{ width: `${message.uploadProgress}%` }} />
                  </div>
                  <span className="text-[9px] tabular-nums font-semibold shrink-0">
                    {message.uploadError ? "Failed" : `${Math.round(message.uploadProgress)}%`}
                  </span>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onCancelUpload?.(message.id);
                }}
                className="p-1 hover:bg-white/10 rounded-full transition"
                aria-label="Cancel upload"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : message.messageType === "image" ? (
            <div className="flex flex-col">
              <div className="relative overflow-hidden rounded-lg border border-border/10 bg-black/5 max-w-[280px] group/img">
                {loadingImage && (
                  <div className="absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-sm z-1">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  </div>
                )}
                <img
                  src={message.mediaUrl}
                  alt={message.mediaName || "Image"}
                  className="max-h-[220px] w-full object-cover cursor-zoom-in hover:opacity-95 transition"
                  onLoad={() => setLoadingImage(false)}
                  onClick={() => setViewerOpen(true)}
                />
                <button
                  onClick={handleDownload}
                  className="absolute top-2 right-2 h-7 w-7 flex items-center justify-center rounded-full bg-black/60 backdrop-blur-sm text-white opacity-0 group-hover/img:opacity-100 transition duration-200"
                  aria-label="Download image"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              </div>
              {text && <p className="mt-2 text-[14.5px] whitespace-pre-wrap">{text}</p>}
            </div>
          ) : message.messageType === "file" ? (
            <div className="flex flex-col">
              <div
                className={cn(
                  "flex items-center gap-3 rounded-xl p-3 border transition max-w-[280px]",
                  isMine
                    ? "bg-white/10 border-white/15 text-primary-foreground"
                    : "bg-background border-border text-foreground"
                )}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
                  <FileIcon className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold" title={message.mediaName}>
                    {message.mediaName}
                  </p>
                  <p className="text-[10px] opacity-75 mt-0.5">{formatSize(message.mediaSize)}</p>
                </div>
                <button
                  onClick={handleDownload}
                  className={cn(
                    "h-8 w-8 flex items-center justify-center rounded-full transition shrink-0 border",
                    isMine
                      ? "hover:bg-white/10 border-white/20 text-primary-foreground"
                      : "hover:bg-muted border-border text-subtext"
                  )}
                  aria-label="Download file"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>
              {text && <p className="mt-2 text-[14.5px] whitespace-pre-wrap">{text}</p>}
            </div>
          ) : (
            <span className={cn(failed && "italic opacity-70", "whitespace-pre-wrap")}>
              {failed ? (
                "Message can't be decrypted"
              ) : (
                <HighlightedText text={text} search={searchTerm} />
              )}
            </span>
          )}

          {/* C. Link Previews */}
          {preview && !message.deletedForEveryone && (
            <a
              href={preview.domain.startsWith("http") ? preview.domain : `https://${preview.domain}`}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "mt-2 block rounded-lg border overflow-hidden transition-all select-none max-w-[280px]",
                isMine
                  ? "border-white/15 bg-white/5 hover:bg-white/10"
                  : "border-border/80 bg-background/50 hover:bg-background/80"
              )}
            >
              {preview.image && (
                <img
                  src={preview.image}
                  alt=""
                  className="h-28 w-full object-cover border-b border-border/40"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
              <div className="p-2.5">
                <p className="text-[10px] font-bold text-primary truncate uppercase tracking-wider">
                  {preview.domain}
                </p>
                {preview.title && (
                  <p className="text-[11.5px] font-semibold mt-0.5 line-clamp-1">
                    {preview.title}
                  </p>
                )}
                {preview.description && (
                  <p className="text-[10.5px] opacity-75 mt-0.5 line-clamp-2 leading-relaxed">
                    {preview.description}
                  </p>
                )}
              </div>
            </a>
          )}

          {/* D. Message Timestamp & Status Ticks */}
          {isGroupEnd && (
            <span
              className={cn(
                "ml-2 inline-flex translate-y-0.5 items-center gap-1 text-[10.5px] tabular-nums select-none",
                isMine ? "text-primary-foreground/75" : "text-subtext"
              )}
            >
              {message.editedAt && <span className="text-[9px] opacity-75">edited</span>}
              {formatTime(message.createdAt)}
              {isMine && <MessageTicks message={message} />}
            </span>
          )}
        </div>

        {/* E. Reactions Row */}
        {hasReactions && !message.deletedForEveryone && (
          <div
            className={cn(
              "flex flex-wrap items-center gap-1 mt-1 z-1 animate-in zoom-in-75 duration-150",
              isMine ? "justify-end" : "justify-start"
            )}
          >
            {Object.entries(message.reactions || {}).map(([emoji, uids]) => {
              const reacted = uids.includes(myUid);
              const names = uids
                .map((uid) => {
                  if (uid === myUid) return "You";
                  return otherProfile?.displayName || "Someone";
                })
                .join(", ");

              return (
                <button
                  key={emoji}
                  onClick={() => onToggleReaction?.(message.id, emoji)}
                  title={names}
                  className={cn(
                    "flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] border transition select-none active:scale-95",
                    reacted
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-surface border-border text-subtext hover:border-subtext/30"
                  )}
                >
                  <span>{emoji}</span>
                  <span className="font-semibold">{uids.length}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. RADIX DROPDOWN ACTIONS TRIGGER BUTTON (shown on hover) */}
      {!message.deletedForEveryone && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "opacity-0 group-hover/bubble:opacity-100 focus:opacity-100 transition p-1 hover:bg-muted text-subtext hover:text-foreground rounded-full shrink-0 self-center",
                isMine ? "mr-1" : "ml-1"
              )}
              aria-label="More actions"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align={isMine ? "end" : "start"} className="w-44 select-none">
            {/* Quick Reactions Block inside Dropdown */}
            <div className="flex items-center justify-between px-2 py-1.5 border-b border-border">
              {["👍", "❤️", "😂", "😮", "😢", "🙏"].map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => onToggleReaction?.(message.id, emoji)}
                  className="p-1 hover:bg-muted text-base rounded transition active:scale-90"
                >
                  {emoji}
                </button>
              ))}
            </div>

            <DropdownMenuItem onClick={() => onQuoteReply?.(message)}>
              <Reply />
              Reply
            </DropdownMenuItem>

            {isMine && message.messageType === "text" && (
              <DropdownMenuItem onClick={() => onStartEdit?.(message)}>
                <Edit3 />
                Edit message
              </DropdownMenuItem>
            )}

            <DropdownMenuItem onClick={() => onPinMessage?.(message.id, text, isMine ? "You" : (otherProfile?.displayName || "User"))}>
              <Pin />
              Pin message
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem onClick={() => onDeleteMessage?.(message.id, false)} destructive>
              <Trash2 />
              Delete for me
            </DropdownMenuItem>

            {isMine && (
              <DropdownMenuItem onClick={() => onDeleteMessage?.(message.id, true)} destructive>
                <Trash2 />
                Delete for everyone
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* 4. Full-screen Media Viewer */}
      {message.mediaUrl && message.messageType === "image" && (
        <MediaViewer
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          src={message.mediaUrl}
          alt={message.mediaName}
        />
      )}
    </div>
  );
}

export const MessageBubble = React.memo(MessageBubbleImpl);
