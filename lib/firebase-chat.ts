import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { encryptMessage } from "@/lib/encryption";
import type { Chat, ChatMessage, MessageType, PublicProfile, TypingState } from "@/types/chat";

/**
 * Deterministic chat id from two uids. Sorting the pair means the id is
 * identical regardless of who opens the chat first — duplicate chats become
 * structurally impossible without any lookup query.
 */
export function chatIdFor(a: string, b: string): string {
  return [a, b].sort().join("__");
}

export function otherParticipant(chat: Chat, uid: string): string | undefined {
  return chat.participants.find((p) => p !== uid);
}

function messagesCol(chatId: string) {
  return collection(db, "chats", chatId, "messages");
}

function typingCol(chatId: string) {
  return collection(db, "chats", chatId, "typing");
}

function mapMessage(
  snap: QueryDocumentSnapshot,
  pending: boolean
): ChatMessage {
  const data = snap.data();
  return {
    id: snap.id,
    chatId: data.chatId,
    senderId: data.senderId,
    receiverId: data.receiverId,
    cipherText: data.cipherText ?? "",
    messageType: data.messageType ?? "text",
    createdAt: data.createdAt ?? null,
    deliveredAt: data.deliveredAt ?? null,
    seenAt: data.seenAt ?? null,
    pending,
    mediaUrl: data.mediaUrl,
    mediaName: data.mediaName,
    mediaSize: data.mediaSize,
    reactions: data.reactions,
    replyToId: data.replyToId ?? null,
    replyToText: data.replyToText ?? null,
    replyToSenderName: data.replyToSenderName ?? null,
    editedAt: data.editedAt ?? null,
    deletedForEveryone: data.deletedForEveryone ?? false,
    deletedBy: data.deletedBy ?? [],
  };
}

/**
 * Whether the current user already has a chat with `otherUid`, given the live
 * chats list from `useChats`. This replaces the old read-before-write
 * `openChat`, which did a `getDoc` on a possibly-non-existent chat and tripped
 * the participant read rule (`resource.data` is null when the doc doesn't
 * exist) → the "Couldn't open that chat" permission error.
 *
 * Chats are now created exclusively when a request is accepted
 * (`acceptChatRequest`), so navigation never needs to probe or lazily create.
 */
export function findExistingChatId(
  chats: Chat[],
  meUid: string,
  otherUid: string
): string | null {
  const id = chatIdFor(meUid, otherUid);
  return chats.some((c) => c.id === id) ? id : null;
}

/**
 * Live list of the current user's chats. array-contains only (no orderBy) so
 * Firestore needs no composite index — we sort by activity client-side.
 */
export function subscribeToChats(
  uid: string,
  cb: (chats: Chat[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "chats"),
    where("participants", "array-contains", uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const chats = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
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
        } satisfies Chat;
      });
      chats.sort(
        (a, b) =>
          (b.lastMessageAt?.toMillis() ?? b.updatedAt?.toMillis() ?? 0) -
          (a.lastMessageAt?.toMillis() ?? a.updatedAt?.toMillis() ?? 0)
      );
      cb(chats);
    },
    (err) => console.warn("Chats subscription error:", err)
  );
}

/**
 * Live message stream for a chat, ordered oldest→newest. Paginated: we listen
 * to the most recent `pageSize` messages (a single-field orderBy — index-free).
 */
export function subscribeToMessages(
  chatId: string,
  pageSize: number,
  cb: (messages: ChatMessage[]) => void
): Unsubscribe {
  const q = query(
    messagesCol(chatId),
    orderBy("createdAt", "desc"),
    limit(pageSize)
  );
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      const messages = snap.docs
        .map((d) => mapMessage(d, d.metadata.hasPendingWrites))
        // desc query → reverse for natural reading order
        .reverse();
      cb(messages);
    },
    (err) => console.warn("Messages subscription error:", err)
  );
}

export async function sendMessage(params: {
  chatId: string;
  senderId: string;
  receiverId: string;
  text: string;
  messageType?: MessageType;
  mediaUrl?: string;
  mediaName?: string;
  mediaSize?: number;
  replyToId?: string | null;
  replyToText?: string | null;
  replyToSenderName?: string | null;
}) {
  const isMedia = params.messageType === "image" || params.messageType === "file";
  // Text messages are encrypted with AES; media metadata details are plaintext for performance
  const cipherText = isMedia ? params.text : encryptMessage(params.text);
  const now = serverTimestamp();

  const batch = writeBatch(db);
  const msgRef = doc(messagesCol(params.chatId));

  const payload: any = {
    chatId: params.chatId,
    senderId: params.senderId,
    receiverId: params.receiverId,
    cipherText,
    messageType: params.messageType ?? "text",
    createdAt: now,
    deliveredAt: null,
    seenAt: null,
  };

  if (params.mediaUrl) payload.mediaUrl = params.mediaUrl;
  if (params.mediaName) payload.mediaName = params.mediaName;
  if (params.mediaSize) payload.mediaSize = params.mediaSize;
  if (params.replyToId) {
    payload.replyToId = params.replyToId;
    payload.replyToText = params.replyToText;
    payload.replyToSenderName = params.replyToSenderName;
  }

  batch.set(msgRef, payload);

  const lastMessageText = params.messageType === "image"
    ? "📷 Photo"
    : params.messageType === "file"
      ? `📁 ${params.mediaName || "File"}`
      : cipherText;

  batch.set(
    doc(db, "chats", params.chatId),
    {
      lastMessage: lastMessageText,
      lastMessageType: params.messageType ?? "text",
      lastMessageSenderId: params.senderId,
      lastMessageAt: now,
      updatedAt: now,
      unread: { [params.receiverId]: increment(1) },
    },
    { merge: true }
  );
  await batch.commit();
}

export async function sendTextMessage(params: {
  chatId: string;
  senderId: string;
  receiverId: string;
  text: string;
}) {
  return sendMessage({ ...params, messageType: "text" });
}

export async function editMessage(chatId: string, messageId: string, text: string) {
  const msgRef = doc(db, "chats", chatId, "messages", messageId);
  const snap = await getDoc(msgRef);
  if (!snap.exists()) return;
  const data = snap.data();

  const isMedia = data.messageType === "image" || data.messageType === "file";
  const cipherText = isMedia ? text : encryptMessage(text);

  const batch = writeBatch(db);
  batch.update(msgRef, {
    cipherText,
    editedAt: serverTimestamp(),
  });

  const chatRef = doc(db, "chats", chatId);
  const chatSnap = await getDoc(chatRef);
  if (chatSnap.exists() && chatSnap.data().lastMessageSenderId === data.senderId) {
    const isLastMessage = chatSnap.data().lastMessageAt?.toMillis() === data.createdAt?.toMillis();
    if (isLastMessage) {
      batch.update(chatRef, {
        lastMessage: cipherText,
        updatedAt: serverTimestamp(),
      });
    }
  }

  await batch.commit();
}

export async function deleteMessageForMe(chatId: string, messageId: string, uid: string) {
  const msgRef = doc(db, "chats", chatId, "messages", messageId);
  const snap = await getDoc(msgRef);
  if (!snap.exists()) return;
  const data = snap.data();
  const deletedBy = data.deletedBy ?? [];
  if (!deletedBy.includes(uid)) {
    deletedBy.push(uid);
  }
  await updateDoc(msgRef, { deletedBy });
}

export async function deleteMessageForEveryone(chatId: string, messageId: string) {
  const msgRef = doc(db, "chats", chatId, "messages", messageId);
  const snap = await getDoc(msgRef);
  if (!snap.exists()) return;
  const data = snap.data();

  const deletedText = encryptMessage("This message was deleted.");

  const batch = writeBatch(db);
  batch.update(msgRef, {
    cipherText: deletedText,
    messageType: "text",
    mediaUrl: null,
    mediaName: null,
    mediaSize: null,
    deletedForEveryone: true,
  });

  const chatRef = doc(db, "chats", chatId);
  const chatSnap = await getDoc(chatRef);
  if (chatSnap.exists() && chatSnap.data().lastMessageSenderId === data.senderId) {
    const isLastMessage = chatSnap.data().lastMessageAt?.toMillis() === data.createdAt?.toMillis();
    if (isLastMessage) {
      batch.update(chatRef, {
        lastMessage: deletedText,
        lastMessageType: "text",
        updatedAt: serverTimestamp(),
      });
    }
  }

  await batch.commit();
}

export async function pinMessage(chatId: string, messageId: string, text: string, senderName: string) {
  const chatRef = doc(db, "chats", chatId);
  await updateDoc(chatRef, {
    pinnedMessageId: messageId,
    pinnedMessageText: text,
    pinnedMessageSenderName: senderName,
    updatedAt: serverTimestamp(),
  });
}

export async function unpinMessage(chatId: string) {
  const chatRef = doc(db, "chats", chatId);
  await updateDoc(chatRef, {
    pinnedMessageId: null,
    pinnedMessageText: null,
    pinnedMessageSenderName: null,
    updatedAt: serverTimestamp(),
  });
}

export async function toggleReaction(chatId: string, messageId: string, emoji: string, uid: string) {
  const msgRef = doc(db, "chats", chatId, "messages", messageId);
  const snap = await getDoc(msgRef);
  if (!snap.exists()) return;
  const data = snap.data();
  const reactions = data.reactions ?? {};
  const uids = reactions[emoji] ?? [];

  if (uids.includes(uid)) {
    const filtered = uids.filter((id: string) => id !== uid);
    if (filtered.length === 0) {
      delete reactions[emoji];
    } else {
      reactions[emoji] = filtered;
    }
  } else {
    uids.push(uid);
    reactions[emoji] = uids;
  }

  await updateDoc(msgRef, { reactions });
}

/**
 * Mark every message the current user received as delivered. Called once the
 * chat's messages load on the receiver's device.
 */
export async function markDelivered(chatId: string, uid: string) {
  const q = query(
    messagesCol(chatId),
    where("receiverId", "==", uid),
    where("deliveredAt", "==", null),
    limit(50)
  );
  const snap = await getDocs(q);
  if (snap.empty) return;
  const batch = writeBatch(db);
  snap.docs.forEach((d) =>
    batch.update(d.ref, { deliveredAt: serverTimestamp() })
  );
  await batch.commit();
}

/**
 * Mark messages seen + clear the unread counter. Called when the chat is open
 * and its newest messages are in view.
 */
export async function markSeen(chatId: string, uid: string) {
  const q = query(
    messagesCol(chatId),
    where("receiverId", "==", uid),
    where("seenAt", "==", null),
    limit(50)
  );
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  const stamp = serverTimestamp();
  snap.docs.forEach((d) =>
    batch.update(d.ref, { seenAt: stamp, deliveredAt: d.data().deliveredAt ?? stamp })
  );
  // Always reset the counter even if there were no unseen docs (idempotent).
  batch.set(
    doc(db, "chats", chatId),
    { unread: { [uid]: 0 } },
    { merge: true }
  );
  await batch.commit();
}

// ---- Typing -------------------------------------------------------------

export async function setTyping(
  chatId: string,
  uid: string,
  isTyping: boolean
) {
  await setDoc(doc(typingCol(chatId), uid), {
    userId: uid,
    isTyping,
    updatedAt: serverTimestamp(),
  });
}

/**
 * Watch whether the OTHER participant is typing. Stale states (>4s without an
 * update) are ignored so a dropped "stop" event can't leave the dots stuck on.
 */
export function subscribeToTyping(
  chatId: string,
  otherUid: string,
  cb: (isTyping: boolean) => void
): Unsubscribe {
  return onSnapshot(
    doc(typingCol(chatId), otherUid),
    (snap) => {
      const data = snap.data() as TypingState | undefined;
      if (!data?.isTyping) return cb(false);
      const updated = data.updatedAt?.toMillis() ?? 0;
      cb(Date.now() - updated < 4000);
    },
    (err) => console.warn("Typing subscription error:", err)
  );
}

export async function clearTyping(chatId: string, uid: string) {
  await deleteDoc(doc(typingCol(chatId), uid)).catch(() => {
    /* best-effort cleanup */
  });
}

// ---- Profiles -----------------------------------------------------------

export async function getPublicProfile(
  uid: string
): Promise<PublicProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return toPublicProfile(uid, snap.data());
}

/** Single mapper for user docs → PublicProfile (keeps the shape consistent). */
function toPublicProfile(
  uid: string,
  data: Record<string, unknown>
): PublicProfile {
  const privacy = data.privacy as { requests?: string } | undefined;
  return {
    uid,
    username: (data.username as string | null) ?? null,
    displayName: (data.displayName as string) ?? "NexTalk user",
    photoURL: (data.photoURL as string | null) ?? null,
    bio: (data.bio as string) ?? "",
    status: (data.status as string) ?? "",
    isOnline: (data.isOnline as boolean) ?? false,
    lastSeen: (data.lastSeen as PublicProfile["lastSeen"]) ?? null,
    requestPolicy:
      privacy?.requests === "friends" || privacy?.requests === "nobody"
        ? privacy.requests
        : "everyone",
  };
}

export function subscribeToProfile(
  uid: string,
  cb: (profile: PublicProfile | null) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, "users", uid),
    (snap) => {
      if (!snap.exists()) return cb(null);
      cb(toPublicProfile(uid, snap.data()));
    },
    (err) => console.warn("Profile subscription error:", err)
  );
}

/** Username search (prefix). Reads usernames/{username} for an exact hit and
 *  a small range scan for prefixes — index-free, Spark-friendly. */
export async function searchUsers(
  term: string,
  excludeUid: string
): Promise<PublicProfile[]> {
  const t = term.toLowerCase().trim();
  if (t.length < 2) return [];

  // Prefix range: [t, t+￿] captures every username starting with `t`.
  // Single-field range → no composite index required (Spark-friendly).
  const q = query(
    collection(db, "users"),
    orderBy("username"),
    where("username", ">=", t),
    where("username", "<=", `${t}`),
    limit(8)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => toPublicProfile(d.id, d.data()))
    .filter((p) => p.uid !== excludeUid && p.username);
}
