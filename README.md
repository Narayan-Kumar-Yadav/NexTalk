# NexTalk

> **Connect Beyond Numbers.** Username-first premium real-time messaging.

NexTalk is a high-fidelity messaging client built on Next.js 15 and Firebase. Unlike conventional chats, NexTalk rejects the requirement of telephone numbers, letting users build their identity entirely around unique custom handles.

---

## 🎨 Design Philosophy

NexTalk is styled with a premium dark-by-default visual palette matching modern developer workflows (like Linear, Apple, or Vercel).
- **HSL Colors**: Tailored HSL dark modes (`#0B0D12` background, `#12151C` card surfaces).
- **Transitions**: Non-jarring, custom 180ms ease-out transitions for theme flips.
- **Typography**: Sleek Inter & Geist display fonts.
- **Motion**: Fluid, micro-interactive feedback on icons, scroll containers, and button toggles.

---

## ✨ Features Completed

### Loop 1 & 2: Shell, Theme, & User Claim
- **Custom Nav Rail**: Side navigation menus for desktop, bottom navigation bars for mobile views.
- **Local Theme Configuration**: Full dark/light system integration with standard preferences sync.
- **Auth Gate**: Real-time Firebase Auth integration for Google OAuth and Email/Password credentials.
- **Onboarding claim**: Single-transaction username reservations ensuring zero collisions.

### Loop 3 & 3.5: Social Graph & Messaging Base
- **Requests Hub**: Segmented incoming and outgoing connection tabs.
- **Presence Listener**: Online and formatted last-seen timestamps.
- **Hero Video Integration**: Apple-style hero background video with Radial/Backdrop overlays and prefers-reduced-motion control.

### Loop 4 & 4.5: Rich Messaging & Production Refinement
- **Reactions & Replies**: Interactive emoji summary rows, and quote reply bubble navigation.
- **Message Controls**: Real-time message edits, local deletes, and global deletes.
- **Pining Board**: Unified Pinning manager with navigation banner shortcuts.
- **In-Chat Search**: Term matches highlighting with quick Up/Down result scrolling.
- **Unread Banner**: Centered unread dividers locking onto new messages since the last load.
- **Pluggable Storage Abstraction**: Modular `StorageProvider` framework, decoupling the client from specific vendor storage SDKs to maintain 100% free Spark quotas.

---

## 💻 Technology Stack

- **Framework**: Next.js 15 (App Router, Strict TypeScript)
- **Database**: Cloud Firestore (Spark-friendly index-free queries)
- **Authentication**: Firebase Authentication
- **State Store**: Zustand (UI configuration parameters)
- **Styling**: Tailwind CSS + `tailwindcss-animate`
- **Component Primitives**: Radix UI (Dropdowns, Dialogs)
- **Feedback Overlay**: Sonner toasts

---

## ⚙️ Environment Configuration

Create a `.env` or `.env.local` file in the root folder with the following variables:

```bash
# Firebase Client SDK Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Local server details
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## 🛠️ Installation & Execution

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the local server**:
   ```bash
   npm run dev
   ```
3. **Run compiler validation**:
   ```bash
   npm run typecheck
   npm run build
   ```

---

## 👥 Credits

- **Author**: **Narayan Kumar Yadav**
- **GitHub**: [Narayan-Kumar-Yadav](https://github.com/Narayan-Kumar-Yadav)
- **LinkedIn**: [Narayan Kumar Yadav](https://www.linkedin.com/in/narayan-kumar-yadav-)
