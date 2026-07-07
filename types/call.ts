import type { Timestamp } from "firebase/firestore";

export type CallStatus =
  | "ringing"
  | "accepted"
  | "rejected"
  | "ended"
  | "busy"
  | "cancelled"
  | "missed";

export interface CallDoc {
  id: string;
  callerId: string;
  callerName: string;
  callerPhotoURL: string | null;
  receiverId: string;
  receiverName: string;
  receiverPhotoURL: string | null;
  status: CallStatus;
  offer?: { type: string; sdp: string } | null;
  answer?: { type: string; sdp: string } | null;
  createdAt: Timestamp | null;
  startedAt?: Timestamp | null;
  endedAt?: Timestamp | null;
  missed?: boolean;
}
