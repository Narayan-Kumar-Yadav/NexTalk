# NexTalk Architecture

**Connect Beyond Numbers.** Username-first messaging. No phone numbers in the
product identity model.

## Stack decisions

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js 15 App Router + TS strict | Server components for static shell, client islands for auth and app state |
| Auth | Firebase Auth | Email/password and Google sign-in with browser persistence |
| Data | Firestore | User profiles live in `users/{uid}` with username reservations in `usernames/{username}` |
| Media | Firebase Storage | Avatar uploads under `users/{uid}/avatar` |
| Realtime | Socket.IO later | Messaging and presence arrive after Loop 2 |
| State | Zustand | Small UI slices without boilerplate |

## Folder structure

```txt
/app
  /(auth)/login       -> sign in
  /(auth)/register    -> sign up
  /onboarding         -> username claim + profile setup
  /(app)/chat         -> protected app shell
  /(app)/settings     -> protected settings
/components
  /ui                 -> primitives
  /auth               -> forms and route guard
  /onboarding         -> username/profile flow
  /shell              -> app navigation
  /settings           -> profile settings
/hooks
/lib                  -> Firebase setup, Firebase user helpers, validators, utils
/providers            -> Firebase Auth provider
/store                -> Zustand slices
/types
```

## Auth flow

```txt
visitor -> /login | /register
  Google popup
  Email/password
        |
Firebase Auth session
        |
AuthProvider subscribes to users/{uid}
        |
no user                 -> /login
user, no username       -> /onboarding
user with username      -> /chat
```

Username availability checks Firestore with `where("username", "==", input)`.
The final claim uses a transaction that writes both `usernames/{username}` and
`users/{uid}` so concurrent claims cannot silently duplicate a username.

## User document

```txt
users/{uid}
  uid
  email
  username
  displayName
  photoURL
  bio
  status
  createdAt
  lastSeen
  isOnline
```

## Socket events (Loop 3 contract, not implemented in Loop 2)

```txt
client -> server: message:send, message:edit, message:delete, typing:start,
                 typing:stop, message:seen, presence:ping
server -> client: message:new, message:updated, message:deleted, typing,
                 receipt:delivered, receipt:seen, presence:update
```

## Theme

CSS variables on `:root` / `.dark`, toggled by `next-themes` with system
detection and localStorage persistence. Tokens come from the design spec: dark
background `#0B0D12`, surface `#12151C`, primary `#22C55E`, etc.

## Loop 3 — Chat engine (Firebase, no Socket.IO)

Realtime is Firestore `onSnapshot`, not Socket.IO (Spark-friendly, zero infra).

Data model:
```
chats/{chatId}                   chatId = sort(uidA,uidB).join("__")
  participants:[uid,uid] lastMessage(ciphertext) lastMessageAt updatedAt
  lastMessageSenderId  unread:{uid:n}
  messages/{id}  chatId senderId receiverId cipherText messageType
                 createdAt deliveredAt seenAt
  typing/{uid}   userId isTyping updatedAt      (ephemeral, one doc per user)
```
Messages are a SUBCOLLECTION so `orderBy(createdAt)` needs no composite index.
Deterministic chatId ⇒ duplicate chats are structurally impossible. Chat list
uses `array-contains` only, sorted client-side (index-free).

Encryption — lib/encryption.ts, AES (crypto-js), key NEXT_PUBLIC_CHAT_SECRET.
Text only. Only ciphertext is written (incl. lastMessage). v1 lightweight.

Receipts — deliveredAt when receiver loads messages; seenAt + unread reset when
newest incoming message is on screen.

Layer — lib/firebase-chat.ts (openChat, subscribe*, sendTextMessage, mark*,
searchUsers) · hooks/use-{chats,messages,typing,profile} · components/chat/*
· routes /chat and /chat/[chatId] (mobile overlay). Perf: memoized bubbles,
hasPendingWrites local echo, batched writes, debounced typing (3s auto-clear),
listener cleanup, incremental pagination.

## Loop 3.5 — Master Context & Chat Requests

### Connection Request Flow
Instead of creating chats immediately, connection is request-gated:
1. **Search**: Find user by prefix-matching username -> returns public details.
2. **Relationship checks**: Check if they are already connected, have a pending request (incoming/outgoing), or have request privacy policy set to "nobody".
3. **Send Request**: Write to `chatRequests/{pairId}` (where `pairId = sort(uidA, uidB).join("__")`). Atomically add a `request_received` notification to target user's subcollection.
4. **Action**: Target accepts request (atomically deletes request, creates `chats/{chatId}`, and sends `request_accepted` notification) or declines request (deletes request). Outgoing requests can be cancelled by the sender.

### Notification Center
Stored at `users/{uid}/notifications/{id}` (subcollection):
- Avoids complex queries, Spark-friendly (index-free desc query).
- Auto-marked read shortly after view.
- **Desktop Dropdown**: The navigation rail notifications item opens a custom scrollable Popover containing recent notifications and a "Mark all read" trigger.

### Page Architectures
- **Profile Page (`/profile`)**: Focuses on user's public identity. Allows updating avatar, display name, status, and bio. Shows real-time Profile Preview card, Copy Username action, Share Profile action, and custom vector QR Code dialog.
- **Settings Page (`/settings`)**: Focuses on system/account configurations. Organized into professional card sections: Appearance (theme), Privacy (request policy), Notifications, Chat Settings, Blocked Users, Storage (cache size), Account info, and About.

### Navigation Updates
- **Mobile bottom navigation**: Conditionally hidden when a chat thread is open (checked using `pathname` matching `/chat/[chatId]`).
- **Avatar Dropdown**: Desktop rail bottom avatar opens a dropdown menu to access Profile, Settings, or trigger Sign Out.

---

## Loop 4 — Rich Messaging & Media Experience

### Message Schema Extensions (`types/chat.ts`)
All message documents now carry optional Loop 4 fields:

| Field | Type | Purpose |
|---|---|---|
| `messageType` | `"text" \| "image" \| "file"` | Content variant |
| `mediaUrl` | `string?` | Firebase Storage download URL |
| `mediaName` | `string?` | Original filename |
| `mediaSize` | `number?` | Bytes, for file card display |
| `reactions` | `Record<string, string[]>?` | Emoji → [uid] map |
| `replyToId` | `string?` | Quoted message ID |
| `replyToText` | `string?` | Quoted message preview text |
| `replyToSenderName` | `string?` | Quoted sender display name |
| `editedAt` | `Timestamp?` | Set on edit, shows "edited" label |
| `deletedForEveryone` | `boolean?` | Tombstone — overwrites text |
| `deletedBy` | `string[]?` | UIDs who deleted for themselves |
| `uploadProgress` | `number?` | Local-only, injected by ChatWindow |
| `uploadError` | `boolean?` | Local-only, upload failure flag |

### Storage Abstraction (`lib/storage-provider.ts` & `lib/firebase-storage.ts`)

To support multi-provider flexibility and keep the project 100% free under the Firebase Spark tier, we introduce a pluggable `StorageProvider` interface:

- **StorageProvider Abstraction (`lib/storage-provider.ts`)**:
  - Defines generic interfaces: `StorageProvider`, `StorageUploadTask`, and `StorageCallbacks`.
  - Client components interact only with `activeStorageProvider.uploadFile(...)`, shielding UI logic from vendor-specific details.
- **FirebaseStorageProvider (`lib/firebase-storage.ts`)**:
  - Implements the generic `StorageProvider` using Firebase Storage SDK resumable uploads.
  - Exposes `firebaseStorageProvider` for future activation.
- **DisabledStorageProvider (`lib/storage-provider.ts` - ACTIVE)**:
  - Default active provider. Intercepts media uploads to present a toast notification (`"This website is still under development. Storage services are temporarily disabled."`) and triggers the `onError` callback to cleanly eject files from the local state queues.
  - Ensures zero Firebase Storage usage/charges.

### Message Actions (`lib/firebase-chat.ts`)
New exported functions, all Spark-compatible (no composite indices):

| Function | Description |
|---|---|
| `sendMessage(params)` | Unified sender for text, image, file with reply support |
| `sendTextMessage(params)` | Thin wrapper around `sendMessage` |
| `editMessage(chatId, messageId, text)` | Updates cipherText + editedAt, bumps lastMessage if needed |
| `deleteMessageForMe(chatId, messageId, uid)` | Appends uid to `deletedBy` array |
| `deleteMessageForEveryone(chatId, messageId)` | Overwrites content with tombstone text |
| `pinMessage(chatId, messageId, text, senderName)` | Writes pin metadata to chat doc |
| `unpinMessage(chatId)` | Clears pin fields from chat doc |
| `toggleReaction(chatId, messageId, emoji, uid)` | Toggle uid in emoji bucket, cleans empty buckets |

### Link Preview API (`app/api/link-preview/route.ts`)
- GET endpoint: `?url=https://...`
- Parses `og:title`, `og:description`, `og:image` from HTML with regex (no external dependencies).
- 4s fetch timeout; graceful fallback returns domain only.
- Response cached with `Cache-Control: public, max-age=7200`.
- Client uses `sessionStorage` per-URL to avoid re-fetching.

### UI Components

#### `components/chat/chat-window.tsx`
- Manages all Loop 4 state: drag-drop, pinned banners, search panel, upload queue.
- Injects upload placeholder `ChatMessage` objects into the rendered list (local-only, not in Firestore).
- Subscribes to the chat document for real-time pin updates.

#### `components/chat/message-composer.tsx`
- Supports `Ctrl+V` image paste, file picker (image + any file), drag-hover zone.
- Renders quoted reply banner and edit-mode banner above the textarea.
- Auto-grows textarea up to 6 rows.

#### `components/chat/message-list.tsx`
- Groups consecutive messages from the same sender within 5-minute windows.
- Renders `DayDivider` on date boundary changes.
- Implements in-chat search: matches extraction → `totalMatches` reported to parent → `activeMatchIndex` scroll-to.
- Filters messages with `deletedBy.includes(myUid)` client-side.

#### `components/chat/message-bubble.tsx`
- Handles `text`, `image`, `file`, `uploadProgress`, and `deletedForEveryone` render paths.
- Renders link preview cards fetched from `/api/link-preview`.
- Shows Radix `DropdownMenu` with quick emoji reactions row + Reply / Edit / Pin / Delete actions.
- Opens `MediaViewer` portal on image click.

#### `components/chat/media-viewer.tsx`
- Portal-mounted fullscreen viewer.
- Drag-to-pan, zoom in/out (0.5×–4×), reset, download, Escape close.

#### `components/chat/chat-header.tsx`
- Added **Search** toggle button and **Info** link (`/chat/[chatId]/info`).

#### `components/chat/chat-info-dashboard.tsx` + `app/(app)/chat/[chatId]/info/page.tsx`
- Contact Info page showing avatar, display name, username, online/last-seen status.
- E2E encryption note.
- Tabbed media gallery: **Photos** (grid), **Files** (list with download), **Links** (URL cards).
- Uses `MediaViewer` for full-screen photo inspection.

---

## Loop 5 — Voice Calling (WebRTC)

Audio-only, 1-to-1 voice calling using WebRTC, compliant with the free Firebase Spark tier (no paid signaling, relay, or serverless functions).

### Calls Schema (`types/call.ts`)
Calls are managed under a top-level collection `calls/{callId}`:

| Field | Type | Purpose |
|---|---|---|
| `callerId` / `receiverId` | `string` | UIDs of call participants |
| `callerName` / `receiverName` | `string` | Display names for ringing/popup HUD |
| `callerPhotoURL` / `receiverPhotoURL` | `string?` | Avatars |
| `status` | `CallStatus` | `"ringing" \| "accepted" \| "rejected" \| "ended" \| "busy" \| "cancelled" \| "missed"` |
| `offer` | `RTCSessionDescriptionInit?` | WebRTC session description from caller |
| `answer` | `RTCSessionDescriptionInit?` | WebRTC session description from receiver |
| `createdAt` / `startedAt` / `endedAt` | `Timestamp?` | Call timestamps for timing/receipts |

### Candidates Subcollection (`calls/{callId}/candidates`)
To perform ICE candidate gathering and exchange, a subcollection is used. When a local candidate is found, it is written to:
`calls/{callId}/candidates/{candidateId}` where the document has:
- `candidate`: string (SDP text)
- `sdpMid`: string | null
- `sdpMLineIndex`: number | null
- `senderId`: string (UID of applicant)
- `createdAt`: Timestamp

### Signaling & Traversal (`lib/webrtc.ts`)
- **STUN Traversal**: Uses Google's free public STUN servers for NAT mapping. No TURN servers are configured.
- **Client-Side ICE Candidate Filtering**: Subscriptions read `candidates/` and filter `senderId !== myUid` client-side to remain Spark compliant without requiring composite queries.

### Calling Engine (`providers/CallProvider.tsx`)
- **Global Listener**: Listens to `calls` where `receiverId == myUid && status == "ringing"`.
- **Busy State**: If an incoming call is detected while already in a call, it is automatically marked `status: "busy"` to reject it.
- **WebRTC Lifecycle**: Handles offer-answer generation, media stream capture, local track attachment, remote stream binding to programmatic `<audio>` outputs, and connection recovery states (`disconnected`/`failed` -> Reconnecting UI).
- **Cleanup Routine**: Disposes of all local tracks, detaches remote audio outputs, closes the `RTCPeerConnection`, and cancels Firestore subscriptions to ensure zero memory leaks.

### Audio Effects Synthesizer (`lib/audio-effects.ts`)
- **Web Audio API**: Ringtone chimes are synthesized entirely in-memory using Web Audio `OscillatorNode` and `GainNode` patches, providing zero-latency ringers without requiring external media assets.

### UI Overlays (`components/call/call-overlay.tsx`)
- App-wide floating overlay displaying:
  - **Outgoing Ringing Screen**: Pulsing rings and cancel controls.
  - **Incoming Calling Popup**: Ringing animation and Accept/Decline action buttons.
  - **Connected Active Call HUD**: Mute toggles, speaker visual buttons, call duration timer, and End Call trigger.
  - **Unstable Connection Warns**: Actionable warning notifications shown when ICE connection state changes to `reconnecting`.


