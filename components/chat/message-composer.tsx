"use client";

import * as React from "react";
import { SendHorizontal, Paperclip, ImageIcon, X, FileIcon } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { decryptMessage } from "@/lib/encryption";
import type { ChatMessage } from "@/types/chat";

interface Props {
  onSend: (
    text: string,
    options?: {
      replyTo?: { id: string; text: string; senderName: string } | null;
      file?: File | null;
    }
  ) => void;
  onTyping: () => void;
  onStopTyping: () => void;
  disabled?: boolean;
  myUid: string;
  otherParticipantName?: string;
  replyTo: ChatMessage | null;
  onClearReply: () => void;
  editingMessage: ChatMessage | null;
  onCancelEdit: () => void;
  onSaveEdit: (messageId: string, newText: string) => void;
}

const MAX_ROWS = 6;

export function MessageComposer({
  onSend,
  onTyping,
  onStopTyping,
  disabled,
  myUid,
  otherParticipantName,
  replyTo,
  onClearReply,
  editingMessage,
  onCancelEdit,
  onSaveEdit,
}: Props) {
  const [text, setText] = React.useState("");
  const [fileAttachment, setFileAttachment] = React.useState<File | null>(null);
  const [filePreview, setFilePreview] = React.useState<string | null>(null);
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const imageInputRef = React.useRef<HTMLInputElement>(null);

  const resize = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const lineHeight = 22;
    const max = lineHeight * MAX_ROWS + 20;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
  }, []);

  React.useEffect(() => resize(), [text, fileAttachment, resize]);

  React.useEffect(() => {
    if (editingMessage) {
      setText(decryptMessage(editingMessage.cipherText));
      ref.current?.focus();
    } else {
      setText("");
    }
  }, [editingMessage]);

  const submit = () => {
    const value = text.trim();
    if (editingMessage) {
      if (!value) return;
      onSaveEdit(editingMessage.id, value);
      onCancelEdit();
      setText("");
    } else {
      if (!value && !fileAttachment) return;
      onSend(value, {
        replyTo: replyTo
          ? {
              id: replyTo.id,
              text: replyTo.messageType === "text" ? decryptMessage(replyTo.cipherText) : "Attachment",
              senderName: replyTo.senderId === myUid ? "You" : (otherParticipantName || "User"),
            }
          : null,
        file: fileAttachment,
      });
      setText("");
      setFileAttachment(null);
      if (filePreview) {
        URL.revokeObjectURL(filePreview);
        setFilePreview(null);
      }
      onClearReply();
    }
    onStopTyping();
    requestAnimationFrame(() => ref.current?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      if (editingMessage) {
        onCancelEdit();
      } else if (replyTo) {
        onClearReply();
      } else if (fileAttachment) {
        clearAttachment();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item) continue;
      if (item.type.indexOf("image") !== -1) {
        e.preventDefault();
        toast.info("This website is still under development. Image pasting is temporarily disabled.");
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileAttachment(file);
      if (file.type.startsWith("image/")) {
        setFilePreview(URL.createObjectURL(file));
      } else {
        setFilePreview(null);
      }
    }
  };

  const clearAttachment = () => {
    setFileAttachment(null);
    if (filePreview) {
      URL.revokeObjectURL(filePreview);
      setFilePreview(null);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isImageAttachment = fileAttachment?.type.startsWith("image/");

  return (
    <div className="border-t border-border bg-surface flex flex-col">
      {/* 1. Reply quoted preview */}
      {replyTo && (
        <div className="flex items-center justify-between border-b border-border bg-muted/30 px-4 py-2.5 text-xs animate-in slide-in-from-bottom-2 duration-150">
          <div className="min-w-0 flex-1 border-l-2 border-primary pl-3">
            <p className="font-semibold text-primary">
              Reply to {replyTo.senderId === myUid ? "You" : (otherParticipantName || "User")}
            </p>
            <p className="truncate text-subtext mt-0.5">
              {replyTo.messageType === "text" ? decryptMessage(replyTo.cipherText) : "Attachment"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClearReply}
            className="p-1 hover:bg-muted rounded-full text-subtext hover:text-foreground transition"
            aria-label="Cancel reply"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. Edit message indicator */}
      {editingMessage && (
        <div className="flex items-center justify-between border-b border-border bg-amber-500/5 px-4 py-2.5 text-xs animate-in slide-in-from-bottom-2 duration-150">
          <div className="min-w-0 flex-1 border-l-2 border-amber-500 pl-3">
            <p className="font-semibold text-amber-600 dark:text-amber-500">Editing Message</p>
            <p className="truncate text-subtext mt-0.5">
              {decryptMessage(editingMessage.cipherText)}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelEdit}
            className="p-1 hover:bg-muted rounded-full text-subtext hover:text-foreground transition"
            aria-label="Cancel edit"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 3. Attachment Preview */}
      {fileAttachment && (
        <div className="p-3 border-b border-border bg-muted/20 flex items-center justify-between animate-in slide-in-from-bottom-2 duration-150">
          <div className="flex items-center gap-3 min-w-0">
            {isImageAttachment && filePreview ? (
              <img
                src={filePreview}
                alt="Upload preview"
                className="h-12 w-12 object-cover rounded-lg border border-border"
              />
            ) : (
              <div className="h-12 w-12 flex items-center justify-center rounded-lg bg-background border border-border">
                <FileIcon className="h-5 w-5 text-primary" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium truncate">{fileAttachment.name}</p>
              <p className="text-[10px] text-subtext mt-0.5">{formatSize(fileAttachment.size)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearAttachment}
            className="p-1 hover:bg-muted rounded-full text-subtext hover:text-foreground transition"
            aria-label="Remove attachment"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      )}

      {/* 4. Inputs & Buttons */}
      <div className="px-3 py-2.5 sm:px-4 flex items-end gap-2">
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          onChange={handleFileChange}
        />
        <input
          type="file"
          accept="image/*"
          ref={imageInputRef}
          className="hidden"
          onChange={handleFileChange}
        />

         {!editingMessage && (
          <div className="flex items-center gap-1.5 self-center pb-0.5">
            <button
              type="button"
              onClick={() => toast.info("This website is still under development. Image uploads are temporarily disabled.")}
              disabled={disabled}
              aria-label="Attach image"
              className="flex h-9 w-9 items-center justify-center rounded-full text-subtext hover:text-foreground hover:bg-muted/80 disabled:opacity-40 transition"
            >
              <ImageIcon className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => toast.info("This website is still under development. File uploads are temporarily disabled.")}
              disabled={disabled}
              aria-label="Attach file"
              className="flex h-9 w-9 items-center justify-center rounded-full text-subtext hover:text-foreground hover:bg-muted/80 disabled:opacity-40 transition"
            >
              <Paperclip className="h-4.5 w-4.5" />
            </button>
          </div>
        )}

        <div className="flex flex-1 items-end rounded-2xl border border-border bg-background px-3 py-1.5 focus-within:border-primary/50">
          <textarea
            ref={ref}
            rows={1}
            value={text}
            disabled={disabled}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value.trim()) onTyping();
              else onStopTyping();
            }}
            onKeyDown={onKeyDown}
            onPaste={handlePaste}
            onBlur={onStopTyping}
            placeholder={editingMessage ? "Edit message" : "Message"}
            aria-label={editingMessage ? "Edit message" : "Message"}
            className="scrollbar-thin max-h-40 w-full resize-none bg-transparent py-1 text-[14.5px] leading-[22px] text-foreground outline-none placeholder:text-subtext/70 font-chat"
          />
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={disabled || (!text.trim() && !fileAttachment)}
          aria-label="Send message"
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-all duration-150 focus-ring",
            (text.trim() || fileAttachment) && !disabled
              ? "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95"
              : "bg-muted text-subtext"
          )}
        >
          <SendHorizontal className="h-[18px] w-[18px]" />
        </button>
      </div>
    </div>
  );
}
