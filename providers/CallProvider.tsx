"use client";

import * as React from "react";
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "./AuthProvider";
import { WEBRTC_CONFIG } from "@/lib/webrtc";
import type { CallDoc, CallStatus } from "@/types/call";
import type { PublicProfile } from "@/types/chat";
import { toast } from "sonner";
import { playIncomingRing, playOutgoingRing } from "@/lib/audio-effects";

import { CallContext, type CallContextValue } from "@/hooks/use-call";

export function CallProvider({ children }: { children: React.ReactNode }) {
  const { profile: myProfile, user } = useAuth();
  // Use Firebase Auth user.uid directly — always available synchronously once
  // authenticated. myProfile?.uid comes from Firestore and may be "" before
  // the profile document loads, which would make callerId="" fail the security rule.
  const myUid = user?.uid ?? "";

  const [call, setCall] = React.useState<CallDoc | null>(null);
  const [callState, setCallState] = React.useState<CallContextValue["callState"]>("idle");
  const [localStream, setLocalStream] = React.useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = React.useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = React.useState(false);
  const [isSpeaker, setIsSpeaker] = React.useState(true);
  const [duration, setDuration] = React.useState(0);

  // References to preserve objects outside state cycles
  const localStreamRef = React.useRef<MediaStream | null>(null);
  const peerConnectionRef = React.useRef<RTCPeerConnection | null>(null);
  const currentCallRef = React.useRef<CallDoc | null>(null);
  
  const ringTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const reconnectTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const durationIntervalRef = React.useRef<NodeJS.Timeout | null>(null);

  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const stopCallingSoundRef = React.useRef<(() => void) | null>(null);
  const candidateListenerUnsubRef = React.useRef<(() => void) | null>(null);

  // Synced ref of currentCall for unload event handlers
  React.useEffect(() => {
    currentCallRef.current = call;
  }, [call]);

  // Cleanup helper
  const cleanupCall = React.useCallback(() => {
    // Stop local tracks
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    setLocalStream(null);

    // Stop remote streams
    if (audioRef.current) {
      audioRef.current.srcObject = null;
    }
    setRemoteStream(null);

    // Close WebRTC Connection
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }

    // Cancel listeners
    if (candidateListenerUnsubRef.current) {
      candidateListenerUnsubRef.current();
      candidateListenerUnsubRef.current = null;
    }

    // Clear chime ringers
    if (stopCallingSoundRef.current) {
      stopCallingSoundRef.current();
      stopCallingSoundRef.current = null;
    }

    // Reset timeouts
    if (ringTimeoutRef.current) {
      clearTimeout(ringTimeoutRef.current);
      ringTimeoutRef.current = null;
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    // Reset parameters
    setCall(null);
    setCallState("idle");
    setIsMuted(false);
    setDuration(0);
  }, []);

  const handleCallEnded = React.useCallback((status: CallStatus) => {
    if (status === "rejected") {
      toast.info("Call rejected.");
    } else if (status === "busy") {
      toast.info("User is currently busy in another call.");
    } else if (status === "ended") {
      toast.info("Call ended.");
    } else if (status === "cancelled") {
      toast.info("Call cancelled.");
    } else if (status === "missed") {
      toast.info("Call not answered.");
    }
    cleanupCall();
  }, [cleanupCall]);

  // Handle browser refresh or unload
  React.useEffect(() => {
    const handleBeforeUnload = () => {
      if (currentCallRef.current && (currentCallRef.current.status === "ringing" || currentCallRef.current.status === "accepted")) {
        updateDoc(doc(db, "calls", currentCallRef.current.id), {
          status: "ended",
          endedAt: serverTimestamp(),
        }).catch(() => {});
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  // Listen for incoming call notifications
  React.useEffect(() => {
    if (!myUid) return;

    const q = query(
      collection(db, "calls"),
      where("receiverId", "==", myUid),
      where("status", "==", "ringing")
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const docs = snap.docs;
      const firstDoc = docs[0];
      if (firstDoc) {
        const docData = firstDoc.data();
        const callObj = { id: firstDoc.id, ...docData } as CallDoc;

        // If currently in a call, automatically reply "busy" to reject the call doc
        if (currentCallRef.current && currentCallRef.current.id !== callObj.id) {
          updateDoc(doc(db, "calls", callObj.id), {
            status: "busy",
            endedAt: serverTimestamp(),
          });
          return;
        }

        if (!currentCallRef.current) {
          setCall(callObj);
          setCallState("ringing_incoming");
        }
      }
    });

    return unsubscribe;
  }, [myUid]);

  // Active call watcher for changes (e.g. state responses)
  React.useEffect(() => {
    if (!call?.id) return;

    const unsubscribe = onSnapshot(doc(db, "calls", call.id), (snap) => {
      if (!snap.exists()) return;
      const data = { id: snap.id, ...snap.data() } as CallDoc;
      setCall(data);

      if (
        data.status === "rejected" ||
        data.status === "cancelled" ||
        data.status === "ended" ||
        data.status === "busy" ||
        data.status === "missed"
      ) {
        handleCallEnded(data.status);
      } else if (data.status === "accepted" && callState === "ringing_outgoing") {
        // Caller sets WebRTC description from receiver response
        if (data.answer && peerConnectionRef.current) {
          peerConnectionRef.current
            .setRemoteDescription(new RTCSessionDescription(data.answer as RTCSessionDescriptionInit))
            .then(() => {
              setCallState("connected");
              if (ringTimeoutRef.current) {
                clearTimeout(ringTimeoutRef.current);
                ringTimeoutRef.current = null;
              }
              if (stopCallingSoundRef.current) {
                stopCallingSoundRef.current();
                stopCallingSoundRef.current = null;
              }
            })
            .catch((err) => {
              console.error("Failed to set remote answer description:", err);
              toast.error("WebRTC session negotiation failed.");
              endCall();
            });
        }
      }
    });

    return unsubscribe;
  }, [call?.id, callState, handleCallEnded]);

  // Trigger ringer chime when incoming call starts
  React.useEffect(() => {
    if (callState === "ringing_incoming") {
      stopCallingSoundRef.current?.();
      stopCallingSoundRef.current = playIncomingRing();
    }
    return () => {
      if (callState !== "ringing_incoming" && stopCallingSoundRef.current) {
        stopCallingSoundRef.current();
        stopCallingSoundRef.current = null;
      }
    };
  }, [callState]);

  // Track call duration chime timers
  React.useEffect(() => {
    if (callState === "connected") {
      setDuration(0);
      durationIntervalRef.current = setInterval(() => {
        setDuration((d) => d + 1);
      }, 1000);
    } else {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }
    }
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }
    };
  }, [callState]);

  // WebRTC creation routine
  const createPeerConnection = (callId: string, peerUid: string) => {
    const pc = new RTCPeerConnection(WEBRTC_CONFIG);
    peerConnectionRef.current = pc;

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === "connected") {
        setCallState("connected");
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      } else if (state === "disconnected" || state === "failed") {
        setCallState("reconnecting");
        reconnectTimeoutRef.current = setTimeout(() => {
          if (peerConnectionRef.current?.connectionState !== "connected") {
            toast.error("Call connection timed out.");
            endCall();
          }
        }, 12000);
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const candidateData = event.candidate.toJSON();
        addDoc(collection(db, "calls", callId, "candidates"), {
          ...candidateData,
          senderId: myUid,
          createdAt: serverTimestamp(),
        }).catch((err) => console.warn("Failed to save local ICE candidate:", err));
      }
    };

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        setRemoteStream(event.streams[0]);
        if (audioRef.current) {
          audioRef.current.srcObject = event.streams[0];
          audioRef.current.play().catch((err) =>
            console.warn("Failed to play remote track audio:", err)
          );
        }
      }
    };

    // Add local tracks to WebRTC engine
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    // Subscribe to remote ICE candidates
    const candidatesRef = collection(db, "calls", callId, "candidates");
    const unsubscribeCandidates = onSnapshot(candidatesRef, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const data = change.doc.data();
          if (data.senderId !== myUid) {
            const candidate = new RTCIceCandidate({
              candidate: data.candidate,
              sdpMid: data.sdpMid,
              sdpMLineIndex: data.sdpMLineIndex,
            });
            pc.addIceCandidate(candidate).catch((err) =>
              console.warn("Failed to add remote ICE candidate:", err)
            );
          }
        }
      });
    });

    candidateListenerUnsubRef.current = unsubscribeCandidates;
    return pc;
  };

  const startCall = async (receiverUid: string, otherProfile: PublicProfile) => {
    // ── Guard: must have a real UID from Firebase Auth ───────────────────────
    if (!myUid) {
      console.error("[NexTalk] startCall: myUid is empty — user not authenticated.");
      toast.error("You must be signed in to make a call.");
      return;
    }

    setCallState("connecting");

    // ── Step 1: Microphone access ────────────────────────────────────────────
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    } catch (micErr: unknown) {
      const e = micErr as DOMException;
      console.error("[NexTalk] Microphone access failed:", e);
      console.error("[NexTalk] error.name:", e.name);
      console.error("[NexTalk] error.message:", e.message);
      toast.error(`Microphone access failed: ${e.name} — ${e.message}`);
      setCallState("idle");
      return;
    }
    localStreamRef.current = stream;
    setLocalStream(stream);

    // ── Step 2: Create Firestore call document ───────────────────────────────
    const callDocRef = doc(collection(db, "calls"));
    const callId = callDocRef.id;

    const callObj: CallDoc = {
      id: callId,
      callerId: myUid,
      callerName: myProfile?.displayName || "Caller",
      callerPhotoURL: myProfile?.photoURL || null,
      receiverId: receiverUid,
      receiverName: otherProfile.displayName,
      receiverPhotoURL: otherProfile.photoURL,
      status: "ringing",
      offer: null,
      createdAt: serverTimestamp() as any,
    };

    try {
      await setDoc(callDocRef, callObj);
      console.log(`[NexTalk] Created call document: calls/${callId}`);
    } catch (createErr: unknown) {
      const e = createErr as Error;
      console.error(`[NexTalk] Failed to create call document at calls/${callId}:`, e);
      console.error("[NexTalk] error.name:", e.name);
      console.error("[NexTalk] error.message:", e.message);
      toast.error(`Failed to create call: ${e.name} — ${e.message}`);
      cleanupCall();
      return;
    }
    setCall(callObj);

    // ── Step 3: Initialize WebRTC peer connection ────────────────────────────
    // ICE candidates will now write to calls/${callId}/candidates — safe because
    // the parent call document was just committed above.
    const pc = createPeerConnection(callId, receiverUid);

    // ── Step 4: Create WebRTC offer and set local description ────────────────
    let offer: RTCSessionDescriptionInit;
    try {
      offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: false });
      await pc.setLocalDescription(offer);
      console.log("[NexTalk] WebRTC offer created and set as local description.");
    } catch (offerErr: unknown) {
      const e = offerErr as Error;
      console.error("[NexTalk] Failed to create WebRTC offer:", e);
      toast.error(`WebRTC offer failed: ${e.name} — ${e.message}`);
      cleanupCall();
      return;
    }

    // ── Step 5: Write SDP offer to Firestore call document ───────────────────
    try {
      await updateDoc(callDocRef, {
        offer: { type: offer.type!, sdp: offer.sdp! },
        status: "ringing",
      });
      console.log(`[NexTalk] Wrote SDP offer to calls/${callId}.`);
    } catch (offerWriteErr: unknown) {
      const e = offerWriteErr as Error;
      console.error(`[NexTalk] Failed to write offer SDP to calls/${callId}:`, e);
      console.error("[NexTalk] error.name:", e.name);
      console.error("[NexTalk] error.message:", e.message);
      toast.error(`Failed to write offer: ${e.name} — ${e.message}`);
      cleanupCall();
      return;
    }

    setCallState("ringing_outgoing");
    stopCallingSoundRef.current = playOutgoingRing();

    // ── Step 6: Set ringing timeout ──────────────────────────────────────────
    ringTimeoutRef.current = setTimeout(() => {
      if (currentCallRef.current?.id === callId && currentCallRef.current.status === "ringing") {
        updateDoc(doc(db, "calls", callId), {
          status: "missed",
          endedAt: serverTimestamp(),
        }).catch((e: Error) => {
          console.warn(`[NexTalk] Failed to mark call ${callId} as missed:`, e.message);
        });
        toast.info("Call not answered.");
      }
    }, 45000);
  };

  const acceptCall = async () => {
    if (!call) return;
    try {
      setCallState("connecting");
      stopCallingSoundRef.current?.();

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch (micErr: unknown) {
        const e = micErr as DOMException;
        console.error("[NexTalk] getUserMedia failed in acceptCall:", e);
        console.error("[NexTalk] error.name:", e.name);
        console.error("[NexTalk] error.message:", e.message);
        throw micErr;
      }
      localStreamRef.current = stream;
      setLocalStream(stream);

      const pc = createPeerConnection(call.id, call.callerId);

      if (call.offer) {
        await pc.setRemoteDescription(new RTCSessionDescription(call.offer as RTCSessionDescriptionInit));
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await updateDoc(doc(db, "calls", call.id), {
        status: "accepted",
        answer: { type: answer.type, sdp: answer.sdp },
        startedAt: serverTimestamp(),
      });

      setCallState("connected");
    } catch (err: unknown) {
      const e = err as DOMException;
      console.error("[NexTalk] acceptCall failed:", e);
      console.error("[NexTalk] error.name:", e?.name);
      console.error("[NexTalk] error.message:", e?.message);
      toast.error(`Microphone error: ${e?.name ?? "Unknown"} — ${e?.message ?? "Could not access microphone."}`);
      rejectCall();
    }
  };

  const rejectCall = async () => {
    if (!call) return;
    stopCallingSoundRef.current?.();
    await updateDoc(doc(db, "calls", call.id), {
      status: "rejected",
      endedAt: serverTimestamp(),
    }).catch(() => {});
    cleanupCall();
  };

  const cancelCall = async () => {
    if (!call) return;
    stopCallingSoundRef.current?.();
    await updateDoc(doc(db, "calls", call.id), {
      status: "cancelled",
      endedAt: serverTimestamp(),
    }).catch(() => {});
    cleanupCall();
  };

  const endCall = async () => {
    if (!call) return;
    stopCallingSoundRef.current?.();
    await updateDoc(doc(db, "calls", call.id), {
      status: "ended",
      endedAt: serverTimestamp(),
    }).catch(() => {});
    cleanupCall();
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled;
        setIsMuted(!track.enabled);
      });
    }
  };

  const toggleSpeaker = () => {
    setIsSpeaker((prev) => !prev);
    // On browsers setSinkId switches between output options, but mute toggles speaker logically
  };

  const value = React.useMemo(
    () => ({
      call,
      callState,
      localStream,
      remoteStream,
      isMuted,
      isSpeaker,
      duration,
      startCall,
      acceptCall,
      rejectCall,
      cancelCall,
      endCall,
      toggleMute,
      toggleSpeaker,
    }),
    [call, callState, localStream, remoteStream, isMuted, isSpeaker, duration]
  );

  return (
    <CallContext.Provider value={value}>
      {children}
      <audio ref={audioRef} autoPlay style={{ display: "none" }} />
    </CallContext.Provider>
  );
}

