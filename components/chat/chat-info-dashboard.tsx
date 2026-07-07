"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ImageIcon, FileText, Link2, Download, ExternalLink, ShieldCheck, Loader2 } from "lucide-react";
import { query, collection, orderBy, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/providers/AuthProvider";
import { useProfile } from "@/hooks/use-profile";
import { decryptMessage } from "@/lib/encryption";
import { formatLastSeen } from "@/lib/time";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";
import { MediaViewer } from "@/components/chat/media-viewer";

interface ChatInfoDashboardProps {
  chatId: string;
}

interface SimplifiedMessage {
  id: string;
  senderId: string;
  cipherText: string;
  messageType: string;
  createdAt: any;
  mediaUrl?: string;
  mediaName?: string;
  mediaSize?: number;
}

const URL_REGEX = /(https?:\/\/[^\s]+)/gi;

export function ChatInfoDashboard({ chatId }: ChatInfoDashboardProps) {
  const { user } = useAuth();
  const myUid = user?.uid ?? "";

  const otherUid = React.useMemo(() => {
    const parts = chatId.split("__");
    return parts.find((p) => p !== myUid) ?? parts[0];
  }, [chatId, myUid]);

  const { profile } = useProfile(otherUid);
  const [messages, setMessages] = React.useState<SimplifiedMessage[]>([]);
  const [loadingMedia, setLoadingMedia] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState<"photos" | "files" | "links">("photos");

  // Media viewer state
  const [viewerOpen, setViewerOpen] = React.useState(false);
  const [viewerUrl, setViewerUrl] = React.useState("");
  const [viewerName, setViewerName] = React.useState("");

  React.useEffect(() => {
    if (!chatId) return;
    const q = query(
      collection(db, "chats", chatId, "messages"),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const msgs = snap.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            senderId: data.senderId,
            cipherText: data.cipherText ?? "",
            messageType: data.messageType ?? "text",
            createdAt: data.createdAt ?? null,
            mediaUrl: data.mediaUrl,
            mediaName: data.mediaName,
            mediaSize: data.mediaSize,
          } as SimplifiedMessage;
        });
        setMessages(msgs);
        setLoadingMedia(false);
      },
      (err) => {
        console.warn("Media feed loading error:", err);
        setLoadingMedia(false);
      }
    );

    return unsub;
  }, [chatId]);

  // Filter categories
  const photos = React.useMemo(() => {
    return messages.filter((m) => m.messageType === "image" && m.mediaUrl);
  }, [messages]);

  const files = React.useMemo(() => {
    return messages.filter((m) => m.messageType === "file" && m.mediaUrl);
  }, [messages]);

  const links = React.useMemo(() => {
    return messages
      .filter((m) => m.messageType === "text")
      .map((m) => {
        let dec = "";
        try {
          dec = decryptMessage(m.cipherText);
        } catch {}
        const match = dec.match(URL_REGEX);
        return match ? { id: m.id, url: match[0], text: dec, senderId: m.senderId } : null;
      })
      .filter(Boolean) as Array<{ id: string; url: string; text: string; senderId: string }>;
  }, [messages]);

  const handleDownload = async (url: string, name: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = name || "download";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, "_blank");
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="flex flex-1 flex-col h-full bg-background overflow-y-auto scrollbar-thin select-none">
      {/* Header */}
      <div className="flex h-14 items-center gap-3 border-b border-border bg-surface px-4 shrink-0">
        <Link
          href={`/chat/${chatId}`}
          className="flex h-9 w-9 items-center justify-center rounded-full text-subtext transition-colors hover:bg-muted focus-ring"
          aria-label="Back to chat"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="text-sm font-semibold">Contact Info</span>
      </div>

      <div className="flex-1 max-w-xl mx-auto w-full p-4 space-y-6">
        {/* User Card */}
        <div className="flex flex-col items-center text-center p-6 rounded-2xl bg-surface border border-border">
          <Avatar className="h-20 w-20 border-2 border-border shadow-md mb-4">
            {profile?.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
            <AvatarFallback className="text-2xl bg-muted">{initials(profile?.displayName)}</AvatarFallback>
          </Avatar>

          <h2 className="text-lg font-bold text-foreground">{profile?.displayName ?? "Loading..."}</h2>
          <p className="text-xs text-subtext mt-0.5">@{profile?.username ?? "username"}</p>

          <div className="flex items-center gap-1.5 mt-3 px-3 py-1 bg-muted/40 rounded-full border border-border/40">
            {profile?.isOnline ? (
              <>
                <span className="h-2 w-2 rounded-full bg-primary" />
                <span className="text-[11px] font-semibold text-primary">online</span>
              </>
            ) : (
              <span className="text-[11px] text-subtext">{formatLastSeen(profile?.lastSeen)}</span>
            )}
          </div>

          <div className="w-full h-px bg-border/60 my-5" />

          {/* Privacy Note */}
          <div className="flex items-start gap-2.5 text-left text-xs text-subtext">
            <ShieldCheck className="h-4.5 w-4.5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-foreground">End-to-End Encrypted</p>
              <p className="mt-0.5 leading-relaxed">
                Messages, voice clips, and text sent are fully encrypted. Files and images are transferred securely.
              </p>
            </div>
          </div>
        </div>

        {/* Media Tabs Header */}
        <div className="flex flex-col rounded-2xl bg-surface border border-border overflow-hidden">
          <div className="flex border-b border-border bg-muted/20">
            <button
              onClick={() => setActiveTab("photos")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold border-b-2 transition-all ${
                activeTab === "photos"
                  ? "border-primary text-primary"
                  : "border-transparent text-subtext hover:text-foreground"
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              Photos ({photos.length})
            </button>
            <button
              onClick={() => setActiveTab("files")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold border-b-2 transition-all ${
                activeTab === "files"
                  ? "border-primary text-primary"
                  : "border-transparent text-subtext hover:text-foreground"
              }`}
            >
              <FileText className="h-4 w-4" />
              Files ({files.length})
            </button>
            <button
              onClick={() => setActiveTab("links")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-semibold border-b-2 transition-all ${
                activeTab === "links"
                  ? "border-primary text-primary"
                  : "border-transparent text-subtext hover:text-foreground"
              }`}
            >
              <Link2 className="h-4 w-4" />
              Links ({links.length})
            </button>
          </div>

          {/* Tab Contents */}
          <div className="p-4 min-h-[220px]">
            {loadingMedia ? (
              <div className="flex items-center justify-center h-[220px]">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : activeTab === "photos" ? (
              photos.length === 0 ? (
                <EmptyFolder text="No shared photos" icon={<ImageIcon className="h-8 w-8" />} />
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        setViewerUrl(item.mediaUrl!);
                        setViewerName(item.mediaName || "Image");
                        setViewerOpen(true);
                      }}
                      className="aspect-square relative rounded-lg overflow-hidden border border-border bg-muted/20 cursor-pointer hover:opacity-90 transition active:scale-98"
                    >
                      <img src={item.mediaUrl} alt="" className="h-full w-full object-cover" />
                    </div>
                  ))}
                </div>
              )
            ) : activeTab === "files" ? (
              files.length === 0 ? (
                <EmptyFolder text="No shared files" icon={<FileText className="h-8 w-8" />} />
              ) : (
                <div className="space-y-2">
                  {files.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-muted/20 text-xs gap-3 hover:bg-muted/30 transition"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
                        <FileText className="h-4.5 w-4.5 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">{item.mediaName}</p>
                        <p className="text-[10px] text-subtext mt-0.5">{formatSize(item.mediaSize)}</p>
                      </div>
                      <button
                        onClick={() => handleDownload(item.mediaUrl!, item.mediaName || "download")}
                        className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-muted border border-border text-subtext hover:text-foreground transition shrink-0"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : (
              links.length === 0 ? (
                <EmptyFolder text="No shared links" icon={<Link2 className="h-8 w-8" />} />
              ) : (
                <div className="space-y-2">
                  {links.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border border-border bg-muted/20 text-xs hover:bg-muted/30 transition flex flex-col gap-1"
                    >
                      <p className="font-semibold text-primary truncate max-w-full">
                        {item.url}
                      </p>
                      <p className="text-subtext line-clamp-2 mt-0.5 leading-relaxed">
                        {item.text}
                      </p>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-primary text-[10px] font-bold mt-2 hover:underline self-start uppercase tracking-wider"
                      >
                        Visit Link
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Portal */}
      {viewerOpen && (
        <MediaViewer
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          src={viewerUrl}
          alt={viewerName}
        />
      )}
    </div>
  );
}

function EmptyFolder({ text, icon }: { text: string; icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center h-[180px] text-subtext text-center space-y-2 animate-fade-in select-none">
      <div className="opacity-50">{icon}</div>
      <p className="text-xs font-semibold opacity-75">{text}</p>
    </div>
  );
}
