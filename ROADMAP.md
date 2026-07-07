# NexTalk Roadmap

**Connect Beyond Numbers.** Username-first premium real-time messaging.

This document outlines the planned trajectory for NexTalk after the successful completion of **Loop 4.5 (Production Polish & UX Refinement)**.

---

## 🗺️ Future Iterations

```mermaid
graph TD
    Loop1[Loop 1: Static Shell & Navigation] --> Loop2[Loop 2: Authentication & Onboarding]
    Loop2 --> Loop3[Loop 3: Direct Messaging & Requests]
    Loop3 --> Loop4[Loop 4: Rich Messaging & Media]
    Loop4 --> Loop45[Loop 4.5: UX Polish & Performance]
    Loop45 --> Loop5[Loop 5: Audio & Video Communication]
    Loop5 --> Loop6[Loop 6: Group Conversations & Channels]
    Loop6 --> Loop7[Loop 7: Premium Customization & E2E Verification]
```

---

## 🎙️ Loop 5 — Audio & Video Communication (Next Phase)

The next major loop turns NexTalk from a high-fidelity chat client into a full-featured communication suite.

- **Voice Messaging (Voice Notes)**:
  - Clean record UI in `MessageComposer` with visual waveform feedback.
  - In-chat voice player with playback speed controls (1×, 1.5×, 2×) and background playback.
  - E2E encrypted voice attachments.
- **WebRTC Calling Suite**:
  - 1-to-1 audio and video calls.
  - Interactive ringing screens, call accept/decline HUD overlay.
  - Secure signaling via Firestore or ephemeral WebSocket connection.
  - Premium call controls (mute, camera flip, screen share).

---

## 👥 Loop 6 — Group Conversations & Channels

Scale up the username-based connection framework from direct 1-to-1 threads into collaborative groups.

- **Group Management**:
  - Unique group handles (e.g. `@groupname`) or private invitation-only links.
  - Dynamic member administration panel (add, kick, promote to admin).
- **Group Rich Messaging**:
  - Reactions, replies, editing, pinning, and typing indicators aggregated per-member.
  - Smart read receipt indicators showing who in the group has read the message.

---

## 🛡️ Loop 7 — Premium Features & Identity Verification

Increase platform trust, personalization, and advanced security options.

- **Encrypted Profile Sharing**:
  - Self-verifying cryptographic signatures for usernames.
  - Custom user verification badges.
- **Premium Themes & Visual Packs**:
  - Glassmorphic backdrop sets, premium custom sound effects, and animated bubble backgrounds.
  - Dynamic gradient custom bubbles visible to both chat participants.
- **Platform Expansion**:
  - Native wrappers (Tauri, Electron) for desktop, integrating local native notifications and global system hotkeys.
