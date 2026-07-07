import type { Timestamp } from "firebase/firestore";
import type { RequestPolicy } from "@/types/user-profile";

export type MessageType = "text" | "image" | "file";

/** A message document under chats/{chatId}/messages/{messageId}. */
export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  receiverId: string;
  cipherText: string;
  messageType: MessageType;
  createdAt: Timestamp | null;
  deliveredAt: Timestamp | null;
  seenAt: Timestamp | null;
  /** True while the write is still round-tripping to the server (local echo). */
  pending?: boolean;
  uploadProgress?: number;
  uploadError?: boolean;

  // Loop 4 Extensions
  mediaUrl?: string;
  mediaName?: string;
  mediaSize?: number;
  reactions?: Record<string, string[]>; // mapping emoji character (e.g. "👍") to array of user UIDs
  replyToId?: string | null;
  replyToText?: string | null;
  replyToSenderName?: string | null;
  editedAt?: Timestamp | null;
  deletedForEveryone?: boolean;
  deletedBy?: string[]; // array of UIDs who deleted the message for themselves
}

/** A chat document at chats/{chatId}. */
export interface Chat {
  id: string;
  participants: string[];
  lastMessage: string | null; // ciphertext, decrypted for preview
  lastMessageType: MessageType | null;
  lastMessageSenderId: string | null;
  lastMessageAt: Timestamp | null;
  updatedAt: Timestamp | null;
  /** Per-participant count of messages the user hasn't seen yet. */
  unread?: Record<string, number>;

  // Loop 4 Pinning
  pinnedMessageId?: string | null;
  pinnedMessageText?: string | null;
  pinnedMessageSenderName?: string | null;
}

/** Minimal public profile used across the chat + social UI. */
export interface PublicProfile {
  uid: string;
  username: string | null;
  displayName: string;
  photoURL: string | null;
  bio: string;
  status: string;
  isOnline: boolean;
  lastSeen: Timestamp | null;
  /** Who may request this user (default "everyone"). */
  requestPolicy: RequestPolicy;
}

/** typing doc under chats/{chatId}/typing/{uid}. */
export interface TypingState {
  userId: string;
  isTyping: boolean;
  updatedAt: Timestamp | null;
}
