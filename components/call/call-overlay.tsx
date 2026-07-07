"use client";

import * as React from "react";
import { useCall } from "@/hooks/use-call";
import { Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX, Shield, AlertTriangle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function CallOverlay() {
  const {
    call,
    callState,
    isMuted,
    isSpeaker,
    duration,
    acceptCall,
    rejectCall,
    cancelCall,
    endCall,
    toggleMute,
    toggleSpeaker,
  } = useCall();

  if (callState === "idle" || !call) return null;

  // Format call duration into MM:SS
  const formatDuration = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const isOutgoing = callState === "ringing_outgoing";
  const isIncoming = callState === "ringing_incoming";
  const isActive = callState === "connected" || callState === "connecting" || callState === "reconnecting";

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/85 backdrop-blur-xl text-white select-none animate-in fade-in duration-300">
      
      {/* 1. Header Area */}
      <div className="mt-12 flex flex-col items-center gap-2.5 px-4 text-center">
        <div className="flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-3 py-1 text-[11px] font-medium text-white/70 select-none">
          <Shield className="h-3.5 w-3.5 text-primary" />
          End-to-End Encrypted Audio
        </div>
        {isActive && duration > 0 && (
          <span className="text-[13px] font-mono tracking-wider tabular-nums text-white/60">
            {formatDuration(duration)}
          </span>
        )}
      </div>

      {/* 2. Central Profile & Status Panel */}
      <div className="flex flex-col items-center gap-6">
        <div className="relative">
          {/* Animated pulsing rings under caller/receiver avatar */}
          {(isOutgoing || isIncoming || callState === "reconnecting" || callState === "connecting") && (
            <div className="absolute inset-0 -m-4 flex items-center justify-center">
              <span className="absolute h-full w-full animate-ping rounded-full bg-primary/20 opacity-75 duration-1000" />
              <span className="absolute h-[110%] w-[110%] animate-pulse rounded-full bg-primary/10 duration-700" />
            </div>
          )}

          <Avatar className="h-28 w-28 border-2 border-white/10 shadow-2xl relative z-10">
            {isOutgoing ? (
              <>
                {call.receiverPhotoURL && <AvatarImage src={call.receiverPhotoURL} alt="" />}
                <AvatarFallback className="text-2xl bg-muted">{initials(call.receiverName)}</AvatarFallback>
              </>
            ) : (
              <>
                {call.callerPhotoURL && <AvatarImage src={call.callerPhotoURL} alt="" />}
                <AvatarFallback className="text-2xl bg-muted">{initials(call.callerName)}</AvatarFallback>
              </>
            )}
          </Avatar>
        </div>

        <div className="space-y-1.5 text-center">
          <h2 className="text-xl font-bold tracking-tight">
            {isOutgoing ? call.receiverName : call.callerName}
          </h2>
          <p className="text-sm font-semibold tracking-wide text-white/65 uppercase text-[11px] animate-pulse">
            {callState === "ringing_outgoing" && "Calling..."}
            {callState === "ringing_incoming" && "Incoming Call"}
            {callState === "connecting" && "Establishing connection..."}
            {callState === "reconnecting" && "Reconnecting..."}
            {callState === "connected" && "Active call"}
          </p>
        </div>

        {callState === "reconnecting" && (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/15 border border-destructive/20 px-3.5 py-1.5 text-xs text-red-400 select-none animate-bounce">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Connection unstable — check internet settings</span>
          </div>
        )}
      </div>

      {/* 3. Action HUD Controls Bar */}
      <div className="mb-16 w-full max-w-sm px-6">
        
        {/* Ringing incoming options */}
        {isIncoming && (
          <div className="flex items-center justify-around gap-4 animate-in slide-in-from-bottom-8 duration-300">
            <button
              onClick={rejectCall}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive text-white hover:bg-destructive/95 active:scale-95 transition-all shadow-lg"
              aria-label="Decline Call"
            >
              <PhoneOff className="h-6 w-6" />
            </button>
            
            <button
              onClick={acceptCall}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white hover:bg-primary/95 active:scale-95 transition-all shadow-lg animate-bounce"
              aria-label="Accept Call"
            >
              <Phone className="h-6 w-6" />
            </button>
          </div>
        )}

        {/* Ringing outgoing cancel option */}
        {isOutgoing && (
          <div className="flex items-center justify-center">
            <button
              onClick={cancelCall}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive text-white hover:bg-destructive/95 active:scale-95 transition-all shadow-lg"
              aria-label="Cancel Call"
            >
              <PhoneOff className="h-6 w-6" />
            </button>
          </div>
        )}

        {/* Connected active options HUD */}
        {isActive && (
          <div className="flex flex-col gap-6 w-full">
            <div className="flex items-center justify-between gap-4 px-8">
              
              {/* Mic toggle */}
              <button
                onClick={toggleMute}
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-full transition-all focus-ring active:scale-95",
                  isMuted
                    ? "bg-white/10 text-white/50 border border-white/20"
                    : "bg-white/15 text-white border border-white/10 hover:bg-white/20"
                )}
                aria-label={isMuted ? "Unmute local microphone" : "Mute local microphone"}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              {/* End call button */}
              <button
                onClick={endCall}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive text-white hover:bg-destructive/95 active:scale-95 transition-all shadow-lg"
                aria-label="End call"
              >
                <PhoneOff className="h-6 w-6" />
              </button>

              {/* Speaker toggle */}
              <button
                onClick={toggleSpeaker}
                className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-full transition-all focus-ring active:scale-95",
                  isSpeaker
                    ? "bg-white/15 text-white border border-white/10 hover:bg-white/20"
                    : "bg-white/10 text-white/50 border border-white/20"
                )}
                aria-label={isSpeaker ? "Disable speaker output" : "Enable speaker output"}
              >
                {isSpeaker ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
              </button>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
