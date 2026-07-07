/**
 * WebRTC configuration options.
 * We use Google's free public STUN servers for NAT traversal.
 * TURN servers are omitted for the Spark tier (no paid signaling or relay).
 */
export const WEBRTC_CONFIG: RTCConfiguration = {
  iceServers: [
    {
      urls: [
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302",
        "stun:stun2.l.google.com:19302",
        "stun:stun3.l.google.com:19302",
        "stun:stun4.l.google.com:19302",
      ],
    },
  ],
  iceCandidatePoolSize: 10,
};
