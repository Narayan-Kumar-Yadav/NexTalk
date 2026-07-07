import type { Timestamp } from "firebase/firestore";

/**
 * Notification kinds. The union is open by design — adding a new social event
 * (mention, reaction, group invite…) means adding a case here and a renderer,
 * with no schema migration.
 */
export type NotificationType =
  | "request_received"
  | "request_accepted"
  | "request_declined";

/**
 * Stored at users/{uid}/notifications/{id} — a subcollection so the feed can be
 * `orderBy(createdAt).limit(n)` with only the automatic single-field index
 * (no composite index, Spark-friendly). `uid` is the recipient (path owner);
 * `actorUid` is who triggered it. `data` is an open bag for type-specific refs
 * (e.g. chatId) so new types don't need new columns.
 */
export interface AppNotification {
  id: string;
  uid: string;
  type: NotificationType;
  actorUid: string;
  read: boolean;
  createdAt: Timestamp | null;
  data: Record<string, string>;
}
