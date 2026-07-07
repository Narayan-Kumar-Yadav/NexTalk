import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";

/**
 * Auth screens: single centered column, brand top-left, quiet footer.
 * No split-panel marketing noise — signing in should feel like one breath.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-6 py-5">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-[360px] animate-fade-up">{children}</div>
      </main>
      <footer className="px-6 py-4 text-center text-xs text-subtext">
        Built by Narayan Kumar Yadav
      </footer>
    </div>
  );
}
