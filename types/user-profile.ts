import type { Timestamp } from "firebase/firestore";

/**
 * Who may send this user a connection request. Enforcement is client-side for
 * now (checked in the request flow); the field exists so privacy can move to
 * security rules later without a data migration.
 */
export type RequestPolicy = "everyone" | "friends" | "nobody";

export interface PrivacySettings {
  requests: RequestPolicy;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  username: string | null;
  displayName: string;
  photoURL: string | null;
  bio: string;
  status: string;
  createdAt: Timestamp | null;
  lastSeen: Timestamp | null;
  isOnline: boolean;
  /** Future-ready privacy controls (default: everyone). */
  privacy?: PrivacySettings;
  /** Placeholder for a future block feature. */
  blockedUids?: string[];
}

export const DEFAULT_REQUEST_POLICY: RequestPolicy = "everyone";
