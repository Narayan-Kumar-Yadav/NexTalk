"use client";

import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { CallProvider } from "@/providers/CallProvider";
import { CallOverlay } from "@/components/call/call-overlay";

/**
 * App shell: persistent navigation + fixed-height viewport. Panels scroll
 * internally; `h-dvh` keeps the layout honest under mobile browser chrome.
 * Wrapped in CallProvider to listen to and broadcast voice calls application-wide.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <CallProvider>
      <AppShell>{children}</AppShell>
      <CallOverlay />
    </CallProvider>
  );
}
