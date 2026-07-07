"use client";

import type { ReactNode } from "react";
import { SocialProvider } from "@/providers/SocialProvider";
import { NavRail } from "@/components/shell/nav-rail";
import { BottomNav } from "@/components/shell/bottom-nav";

/**
 * Authenticated app frame: persistent nav (rail on desktop, bottom bar on
 * mobile) wrapping the routed section. SocialProvider mounts here so request /
 * notification listeners are shared app-wide (single set of snapshots).
 *
 * The content column is padded for the mobile bottom bar; an open chat renders
 * as a `fixed` overlay that covers the bar for an immersive thread.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SocialProvider>
      <div className="relative flex h-dvh w-full overflow-hidden">
        <NavRail />
        <div className="relative flex min-w-0 flex-1 overflow-hidden pb-16 md:pb-0">
          {children}
        </div>
        <BottomNav />
      </div>
    </SocialProvider>
  );
}
