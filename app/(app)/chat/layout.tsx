import type { ReactNode } from "react";
import { Sidebar } from "@/components/shell/sidebar";

/**
 * Chat shell. The sidebar is always mounted (its listeners stay warm); the
 * child slot is the active conversation or the desktop empty state.
 *
 * Responsive behavior is handled by the panels themselves:
 *  - /chat        → sidebar visible, empty panel (desktop only)
 *  - /chat/{id}   → the window hides the sidebar on mobile, both show on md+
 */
export default function ChatLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Sidebar />
      {children}
    </>
  );
}
