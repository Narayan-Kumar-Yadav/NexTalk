import * as React from "react";
import type { CallDoc } from "@/types/call";
import type { PublicProfile } from "@/types/chat";

export interface CallContextValue {
  call: CallDoc | null;
  callState: "idle" | "ringing_outgoing" | "ringing_incoming" | "connecting" | "connected" | "reconnecting" | "ended";
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  isMuted: boolean;
  isSpeaker: boolean;
  duration: number;
  startCall: (receiverUid: string, otherProfile: PublicProfile) => Promise<void>;
  acceptCall: () => Promise<void>;
  rejectCall: () => Promise<void>;
  cancelCall: () => Promise<void>;
  endCall: () => Promise<void>;
  toggleMute: () => void;
  toggleSpeaker: () => void;
}

export const CallContext = React.createContext<CallContextValue | undefined>(undefined);

export function useCall() {
  const value = React.useContext(CallContext);
  if (!value) {
    throw new Error("useCall must be used inside a CallProvider");
  }
  return value;
}
