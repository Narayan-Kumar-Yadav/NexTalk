# NexTalk Changelog

All notable changes to the NexTalk platform are documented here.

---

## [v0.6.0] - 2026-07-07
### Added
- **Loop 5 — Voice Calling (WebRTC)**:
  - 1-to-1 audio-only calls connecting users directly using WebRTC peer connections.
  - Spark-compliant signaling infrastructure using Firestore (`calls/` collection and `candidates/` subcollection).
  - Fully in-memory, synthesized calling tones (outgoing/incoming ringtones) using Web Audio API oscillators, avoiding external downloads.
  - Floating responsive calling HUD overlay: outgoing ringing, incoming alert options (Accept/Decline), connection status flags, and call timer.
  - Dynamic ICE candidate exchange and track attachments.
  - Call controls: local microphone mute and visual speaker toggles.
  - Call lifecycle cleanup: disposes of media tracks, closes RTCPeerConnections, and unbinds listeners on ends, cancels, or page closes.
  - Connection indicator: monitors connection drop states and raises Reconnecting warnings.

---

## [v0.5.0] - 2026-07-07
### Added
- **Loop 4.5 Production Polish & UX Refinement**:
  - Centered visual **"New Messages" divider** inside the message stream, locking onto the oldest unread message upon opening.
  - Interactive **scroll-wheel / trackpad zoom** support inside the fullscreen `MediaViewer`.
  - Global CSS animations for the `TypingIndicator` dot-wave, with full `@media (prefers-reduced-motion)` suppression.
  - Keyboard accessibility enhancements: `Escape` key shortcut inside `MessageComposer` cancels editing, replies, or file attachments instantly.
  - ARIA attributes throughout: `role="group"` and dynamic context speech strings on message bubbles, `role="separator"` on dividers, and descriptive labels on header actions.
  - Detailed product lifecycle tracking files: `ROADMAP.md` and `CHANGELOG.md`.

### Fixed
- **Critical Security**: Patched `storage.rules` to correctly permit authed uploads to the `chats/` bucket path for Loop 4 media sharing.
- **Visual Bugs**: Resolved display text parsing in the chat list item previews, showing "📷 Photo" and "📁 File" instead of blank cards or decryption errors.
- **Code Quality**: Removed dead/unused `loadingProfile` variables inside the dashboard components and aligned all Composer controls to strictly use `type="button"`.

---

## [v0.4.0] - 2026-07-06
### Added
- **Loop 4 - Rich Messaging, Media & Premium Chat Experience**:
  - E2E-encrypted image and generic file attachment transfers using Firebase Storage resumable upload sessions.
  - Quick emoji reactions panel (👍, ❤️, 😂, 😮, 😢, 🙏) and reaction counts.
  - Quote-replies, editing existing text messages, and deletion options (for Me vs. for Everyone).
  - Drag-and-drop file upload zone overlays and copy-paste clipboard hook.
  - Pinning critical messages with real-time navigation banner shortcuts.
  - Conversation media and link library tabs (Photos, Files, Links) inside `/chat/[chatId]/info`.
  - Zero-dependency OG link-scraping API route `/api/link-preview` with browser caching.

---

## [v0.3.5] - 2026-07-05
### Added
- Cinematic ambient loops on the landing page hero section.
- Spacing, loading skeleton screens, and dark-mode color pass audits.

---

## [v0.3.0] - 2026-07-03
### Added
- **Loop 3 - Real-time Chat Threads & Social Graph**:
  - Direct message channels sorted dynamically by active conversations.
  - Incoming/Outgoing connection request panels searching users by unique username handle.
  - Live activity presence updates (online / last-seen timestamps).
  - Real-time in-app user notifications for connections and acceptances.

---

## [v0.2.0] - 2026-06-30
### Added
- **Loop 2 - Authentication & Custom Onboarding**:
  - Firebase Authentication integration supporting Email/Password and Google OAuth.
  - Strict username registration flow with unique-claim database transactions.
  - Live username availability checks and regex validation.

---

## [v0.1.0] - 2026-06-25
### Added
- **Loop 1 - Core Layout & Navigation**:
  - App shell layouts (Desktop side rails, Mobile navigation bottom bars).
  - Fluid theme-toggle selectors with system dark/light configuration syncing.
