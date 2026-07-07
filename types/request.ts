import type { Timestamp } from "firebase/firestore";

/**
 * A pending connection request between two users.
 *
 * Doc id = deterministic pair id `sort(fromUid,toUid).join("__")`, identical to
 * the eventual chat id. This structurally prevents duplicate requests between
 * the same pair, and lets accept reuse the id for the chat with zero lookups.
 *
 * Only *pending* requests are ever stored — accept / decline / cancel all
 * delete the doc. That keeps queries to a single equality filter (no composite
 * index) and the collection permanently small.
 */
export interface ChatRequest {
  id: string;
  fromUid: string;
  toUid: string;
  participants: string[]; // sorted [a, b]
  intro: string | null; // optional short introduction (future-ready)
  createdAt: Timestamp | null;
}
