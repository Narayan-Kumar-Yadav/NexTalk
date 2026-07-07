import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";

/**
 * App shell: persistent navigation + fixed-height viewport. Panels scroll
 * internally; `h-dvh` keeps the layout honest under mobile browser chrome.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
