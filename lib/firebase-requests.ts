import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { chatIdFor } from "@/lib/firebase-chat";
import {
  buildNotification,
  newNotificationRef,
} from "@/lib/firebase-notifications";
import type { ChatRequest } from "@/types/request";

/** Request/chat share the same deterministic pair id. */
export function requestPairId(a: string, b: string): string {
  return chatIdFor(a, b);
}

function requestRef(pairId: string) {
  return doc(db, "chatRequests", pairId);
}

function mapRequest(id: string, data: Record<string, unknown>): ChatRequest {
  return {
    id,
    fromUid: data.fromUid as string,
    toUid: data.toUid as string,
    participants: (data.participants as string[]) ?? [],
    intro: (data.intro as string | null) ?? null,
    createdAt: (data.createdAt as ChatRequest["createdAt"]) ?? null,
  };
}

/**
 * Send a connection request. Guards against self-requests and duplicates in
 * either direction. Notifies the recipient in the same atomic batch.
 *
 * Reads the request doc by id first (a doc that either party is allowed to
 * read) — this never hits the chat participant rule, so it can't reproduce the
 * old "Couldn't open that chat" permission error.
 */
export async function sendChatRequest(params: {
  fromUid: string;
  toUid: string;
  intro?: string | null;
}): Promise<void> {
  const { fromUid, toUid } = params;
  if (fromUid === toUid) {
    throw new Error("You can't send a request to yourself.");
  }

  const pairId = requestPairId(fromUid, toUid);
  const existing = await getDoc(requestRef(pairId));
  if (existing.exists()) {
    const data = existing.data();
    throw new Error(
      data.fromUid === fromUid
        ? "You've already sent this person a request."
        : "This person already sent you a request — check Requests."
    );
  }

  const batch = writeBatch(db);
  batch.set(requestRef(pairId), {
    fromUid,
    toUid,
    participants: [fromUid, toUid].sort(),
    intro: params.intro?.trim() || null,
    createdAt: serverTimestamp(),
  });
  batch.set(
    newNotificationRef(toUid),
    buildNotification({
      uid: toUid,
      type: "request_received",
      actorUid: fromUid,
    })
  );
  await batch.commit();
}

/**
 * Accept an incoming request (caller is the recipient). Atomically:
 *  1. create the chat (merge → idempotent; never clobbers an existing chat),
 *  2. delete the request,
 *  3. notify the original sender.
 *
 * Deterministic chatId + merge guarantees exactly one chat and no permission
 * probe on a non-existent doc.
 */
export async function acceptChatRequest(
  req: ChatRequest,
  meUid: string
): Promise<string> {
  const other = req.fromUid;
  const chatId = chatIdFor(meUid, other);

  const batch = writeBatch(db);
  batch.set(
    doc(db, "chats", chatId),
    {
      participants: [meUid, other].sort(),
      lastMessage: null,
      lastMessageType: null,
      lastMessageSenderId: null,
      lastMessageAt: null,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      unread: { [meUid]: 0, [other]: 0 },
    },
    { merge: true }
  );
  batch.delete(requestRef(req.id));
  batch.set(
    newNotificationRef(other),
    buildNotification({
      uid: other,
      type: "request_accepted",
      actorUid: meUid,
      data: { chatId },
    })
  );
  await batch.commit();
  return chatId;
}

/**
 * Decline an incoming request. Silent by design — we don't notify the sender
 * that they were declined (kinder, and avoids a passive-aggressive ping). The
 * `request_declined` type stays available for a future opt-in.
 */
export async function declineChatRequest(req: ChatRequest): Promise<void> {
  await deleteDoc(requestRef(req.id));
}

/** Cancel a request you sent (outgoing). */
export async function cancelChatRequest(pairId: string): Promise<void> {
  await deleteDoc(requestRef(pairId));
}

/** Single equality filter → automatic single-field index (no composite). */
export function subscribeToIncomingRequests(
  uid: string,
  cb: (requests: ChatRequest[]) => void
): Unsubscribe {
  const q = query(collection(db, "chatRequests"), where("toUid", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapRequest(d.id, d.data()));
      items.sort(
        (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
      );
      cb(items);
    },
    (err) => console.warn("Incoming requests subscription error:", err)
  );
}

export function subscribeToOutgoingRequests(
  uid: string,
  cb: (requests: ChatRequest[]) => void
): Unsubscribe {
  const q = query(collection(db, "chatRequests"), where("fromUid", "==", uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => mapRequest(d.id, d.data()));
      items.sort(
        (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
      );
      cb(items);
    },
    (err) => console.warn("Outgoing requests subscription error:", err)
  );
}
