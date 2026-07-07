import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
  type DocumentReference,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { AppNotification, NotificationType } from "@/types/notification";

const FEED_LIMIT = 30;

export function notificationsCol(uid: string) {
  return collection(db, "users", uid, "notifications");
}

/** A fresh notification ref (generated id) for the recipient's subcollection. */
export function newNotificationRef(uid: string): DocumentReference {
  return doc(notificationsCol(uid));
}

/**
 * Shape a notification payload. Kept side-effect free so callers can enlist it
 * into an existing writeBatch (e.g. alongside the request/chat writes) —
 * everything commits atomically.
 */
export function buildNotification(params: {
  uid: string;
  type: NotificationType;
  actorUid: string;
  data?: Record<string, string>;
}) {
  return {
    uid: params.uid,
    type: params.type,
    actorUid: params.actorUid,
    read: false,
    createdAt: serverTimestamp(),
    data: params.data ?? {},
  };
}

/**
 * Live notification feed (newest first). orderBy on a subcollection with no
 * where clause uses only the automatic single-field index — no composite
 * index, Spark-friendly.
 */
export function subscribeToNotifications(
  uid: string,
  cb: (items: AppNotification[]) => void
): Unsubscribe {
  const q = query(
    notificationsCol(uid),
    orderBy("createdAt", "desc"),
    limit(FEED_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            uid,
            type: data.type,
            actorUid: data.actorUid,
            read: data.read ?? false,
            createdAt: data.createdAt ?? null,
            data: data.data ?? {},
          } satisfies AppNotification;
        })
      );
    },
    (err) => console.warn("Notifications subscription error:", err)
  );
}

export async function markNotificationRead(uid: string, id: string) {
  await updateDoc(doc(notificationsCol(uid), id), { read: true });
}

/** Mark a set of notifications read in one batch (called when the feed opens). */
export async function markNotificationsRead(uid: string, ids: string[]) {
  if (ids.length === 0) return;
  const batch = writeBatch(db);
  ids.forEach((id) => batch.update(doc(notificationsCol(uid), id), { read: true }));
  await batch.commit();
}
