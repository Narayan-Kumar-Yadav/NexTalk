"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, AtSign, Check, Loader2, MessageSquare, Search } from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/use-debounce";
import { useAuth } from "@/providers/AuthProvider";
import { useSocial } from "@/providers/SocialProvider";
import { findExistingChatId, searchUsers } from "@/lib/firebase-chat";
import {
  acceptChatRequest,
  requestPairId,
  sendChatRequest,
} from "@/lib/firebase-requests";
import { initials } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import type { PublicProfile } from "@/types/chat";
import type { Chat } from "@/types/chat";
import type { ChatRequest } from "@/types/request";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chats: Chat[];
}

type Relationship =
  | { kind: "chat"; chatId: string }
  | { kind: "outgoing" }
  | { kind: "incoming" }
  | { kind: "blocked" }
  | { kind: "none" };

function getRelationship(
  p: PublicProfile,
  myUid: string,
  chats: Chat[],
  incoming: ChatRequest[],
  outgoing: ChatRequest[]
): Relationship {
  const chatId = findExistingChatId(chats, myUid, p.uid);
  if (chatId) return { kind: "chat", chatId };
  const pairId = requestPairId(myUid, p.uid);
  if (outgoing.some((r) => r.id === pairId)) return { kind: "outgoing" };
  if (incoming.some((r) => r.id === pairId)) return { kind: "incoming" };
  if (p.requestPolicy === "nobody") return { kind: "blocked" };
  return { kind: "none" };
}

/**
 * People finder. Two steps — search, then a user preview where the primary
 * action adapts to the relationship (Message / Requested / Accept / Send
 * request). Chats are never created here; only requests are sent. Accept is the
 * only path that creates a chat, so there's exactly one chat per pair.
 */
export function NewChatDialog({ open, onOpenChange, chats }: Props) {
  const router = useRouter();
  const { user } = useAuth();
  const { incoming, outgoing } = useSocial();

  const [term, setTerm] = React.useState("");
  const [results, setResults] = React.useState<PublicProfile[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [selected, setSelected] = React.useState<PublicProfile | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const debounced = useDebounce(term, 300);

  React.useEffect(() => {
    if (!open) {
      setTerm("");
      setResults([]);
      setSelected(null);
      setSent(false);
    }
  }, [open]);

  React.useEffect(() => {
    if (!user) return;
    const q = debounced.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    searchUsers(q, user.uid)
      .then((r) => !cancelled && setResults(r))
      .catch(() => !cancelled && setResults([]))
      .finally(() => !cancelled && setSearching(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, user]);

  const relationship = React.useMemo<Relationship>(() => {
    if (!user || !selected) return { kind: "none" };
    return getRelationship(selected, user.uid, chats, incoming, outgoing);
  }, [user, selected, chats, incoming, outgoing]);

  const goToChat = React.useCallback((chatId: string) => {
    onOpenChange(false);
    router.push(`/chat/${chatId}`);
  }, [onOpenChange, router]);

  const sendRequest = async () => {
    if (!user || !selected) return;
    setBusy(true);
    try {
      await sendChatRequest({ fromUid: user.uid, toUid: selected.uid });
      setSent(true);
      toast.success(`Request sent to ${selected.displayName}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't send the request.");
    } finally {
      setBusy(false);
    }
  };

  const acceptIncoming = async () => {
    if (!user || !selected) return;
    const pairId = requestPairId(user.uid, selected.uid);
    const req = incoming.find((r) => r.id === pairId);
    if (!req) return;
    setBusy(true);
    try {
      const chatId = await acceptChatRequest(req, user.uid);
      goToChat(chatId);
    } catch {
      toast.error("Couldn't accept the request.");
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 overflow-hidden sm:max-w-[420px]" showClose={false}>
        <VisuallyHidden>
          <DialogTitle>Find people</DialogTitle>
          <DialogDescription>Search by username and send a request</DialogDescription>
        </VisuallyHidden>

        {selected ? (
          <UserPreview
            profile={selected}
            relationship={relationship}
            busy={busy}
            sent={sent}
            onBack={() => {
              setSelected(null);
              setSent(false);
            }}
            onMessage={goToChat}
            onSend={sendRequest}
            onAccept={acceptIncoming}
          />
        ) : (
          <SearchView
            term={term}
            onTerm={setTerm}
            searching={searching}
            results={results}
            query={debounced.trim()}
            onSelect={setSelected}
            myUid={user?.uid ?? ""}
            chats={chats}
            incoming={incoming}
            outgoing={outgoing}
            onChatOpen={goToChat}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SearchView({
  term,
  onTerm,
  searching,
  results,
  query,
  onSelect,
  myUid,
  chats,
  incoming,
  outgoing,
  onChatOpen,
}: {
  term: string;
  onTerm: (v: string) => void;
  searching: boolean;
  results: PublicProfile[];
  query: string;
  onSelect: (p: PublicProfile) => void;
  myUid: string;
  chats: Chat[];
  incoming: ChatRequest[];
  outgoing: ChatRequest[];
  onChatOpen: (chatId: string) => void;
}) {
  return (
    <>
      <div className="flex items-center gap-2.5 border-b border-border px-4 py-3 bg-surface/50">
        <Search className="h-4 w-4 shrink-0 text-subtext" />
        <input
          autoFocus
          value={term}
          onChange={(e) => onTerm(e.target.value.toLowerCase().replace(/\s/g, ""))}
          placeholder="Search by username"
          aria-label="Search by username"
          autoCapitalize="none"
          spellCheck={false}
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-subtext/70"
        />
        {searching && (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-subtext" />
        )}
      </div>

      <div className="scrollbar-thin max-h-[46vh] min-h-[160px] overflow-y-auto p-2 space-y-0.5">
        {query.length < 2 ? (
          <p className="px-3 py-10 text-center text-xs text-subtext">
            Type at least 2 characters to find people by @username.
          </p>
        ) : !searching && results.length === 0 ? (
          <p className="px-3 py-10 text-center text-xs text-subtext">
            No one found for “{query}”.
          </p>
        ) : (
          results.map((p) => (
            <SearchResultItem
              key={p.uid}
              profile={p}
              myUid={myUid}
              chats={chats}
              incoming={incoming}
              outgoing={outgoing}
              onSelect={onSelect}
              onChatOpen={onChatOpen}
            />
          ))
        )}
      </div>
    </>
  );
}

function SearchResultItem({
  profile,
  myUid,
  chats,
  incoming,
  outgoing,
  onSelect,
  onChatOpen,
}: {
  profile: PublicProfile;
  myUid: string;
  chats: Chat[];
  incoming: ChatRequest[];
  outgoing: ChatRequest[];
  onSelect: (p: PublicProfile) => void;
  onChatOpen: (chatId: string) => void;
}) {
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  const rel = React.useMemo(() => {
    return getRelationship(profile, myUid, chats, incoming, outgoing);
  }, [profile, myUid, chats, incoming, outgoing]);

  const handleAction = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (rel.kind === "chat") {
      onChatOpen(rel.chatId);
    } else if (rel.kind === "incoming") {
      const pairId = requestPairId(myUid, profile.uid);
      const req = incoming.find((r) => r.id === pairId);
      if (!req) return;
      setBusy(true);
      try {
        const chatId = await acceptChatRequest(req, myUid);
        toast.success(`Connected with ${profile.displayName}.`);
        onChatOpen(chatId);
      } catch {
        toast.error("Couldn't accept connection request.");
      } finally {
        setBusy(false);
      }
    } else if (rel.kind === "none") {
      setBusy(true);
      try {
        await sendChatRequest({ fromUid: myUid, toUid: profile.uid });
        setSent(true);
        toast.success(`Request sent to ${profile.displayName}.`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Couldn't send request.");
      } finally {
        setBusy(false);
      }
    }
  };

  return (
    <div
      onClick={() => onSelect(profile)}
      className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-all hover:bg-muted focus-ring cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <Avatar className="h-9 w-9">
          {profile.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
          <AvatarFallback>{initials(profile.displayName)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{profile.displayName}</p>
          <p className="flex items-center truncate text-xs text-subtext">
            <AtSign className="mr-0.5 h-3 w-3" />
            {profile.username}
          </p>
        </div>
      </div>

      <div className="shrink-0 ml-2">
        {rel.kind === "chat" ? (
          <Button
            size="sm"
            variant="ghost"
            className="text-xs h-7 text-primary hover:text-primary hover:bg-primary/10 px-2.5 font-semibold"
            onClick={handleAction}
          >
            Message
          </Button>
        ) : rel.kind === "incoming" ? (
          <Button
            size="sm"
            className="text-xs h-7 px-3 font-semibold"
            loading={busy}
            onClick={handleAction}
          >
            Accept
          </Button>
        ) : rel.kind === "outgoing" || sent ? (
          <span className="text-[11px] font-semibold text-subtext bg-muted border border-border px-2.5 py-1 rounded-md">
            Requested
          </span>
        ) : rel.kind === "blocked" ? (
          <span className="text-[11px] font-medium text-subtext italic px-2">
            Locked
          </span>
        ) : (
          <Button
            size="sm"
            variant="outline"
            className="text-xs h-7 px-3 font-semibold"
            loading={busy}
            onClick={handleAction}
          >
            Request
          </Button>
        )}
      </div>
    </div>
  );
}

function UserPreview({
  profile,
  relationship,
  busy,
  sent,
  onBack,
  onMessage,
  onSend,
  onAccept,
}: {
  profile: PublicProfile;
  relationship: Relationship;
  busy: boolean;
  sent: boolean;
  onBack: () => void;
  onMessage: (chatId: string) => void;
  onSend: () => void;
  onAccept: () => void;
}) {
  return (
    <div className="p-5">
      <button
        onClick={onBack}
        className="mb-3 inline-flex items-center gap-1.5 rounded-md text-[13px] text-subtext transition-colors hover:text-foreground focus-ring"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <div className="flex flex-col items-center pt-2 text-center">
        <div className="relative">
          <Avatar className="h-20 w-20">
            {profile.photoURL && <AvatarImage src={profile.photoURL} alt="" />}
            <AvatarFallback className="text-xl">
              {initials(profile.displayName)}
            </AvatarFallback>
          </Avatar>
          {profile.isOnline && (
            <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full border-2 border-surface bg-primary" />
          )}
        </div>

        <h2 className="mt-3 text-lg font-semibold">{profile.displayName}</h2>
        <p className="flex items-center text-sm text-subtext">
          <AtSign className="mr-0.5 h-3.5 w-3.5" />
          {profile.username}
        </p>
        {profile.bio && (
          <p className="mt-2.5 max-w-[320px] text-[13px] leading-relaxed text-foreground/80">
            {profile.bio}
          </p>
        )}
      </div>

      <div className="mt-6">
        {relationship.kind === "chat" ? (
          <Button className="w-full font-semibold" onClick={() => onMessage(relationship.chatId)}>
            <MessageSquare />
            Message
          </Button>
        ) : relationship.kind === "incoming" ? (
          <Button className="w-full font-semibold" onClick={onAccept} loading={busy}>
            {!busy && <Check />}
            Accept request
          </Button>
        ) : relationship.kind === "outgoing" || sent ? (
          <Button className="w-full font-semibold" variant="secondary" disabled>
            <Check />
            Request sent
          </Button>
        ) : relationship.kind === "blocked" ? (
          <Button className="w-full font-semibold" variant="secondary" disabled>
            Not accepting requests
          </Button>
        ) : (
          <Button className="w-full font-semibold" onClick={onSend} loading={busy}>
            Send request
          </Button>
        )}
        <p className="mt-2.5 text-center text-[11px] text-subtext leading-relaxed">
          {relationship.kind === "chat"
            ? "You're already connected."
            : relationship.kind === "incoming"
              ? "They already requested you — accept to start chatting."
              : "They'll need to accept before you can message."}
        </p>
      </div>
    </div>
  );
}
