import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Shared frame for the full-width sections (Requests, Notifications, Profile,
 * Settings). Centered, scrollable, consistent header rhythm — so every section
 * feels like the same product, not a grab-bag of pages.
 */
export function SectionShell({
  title,
  description,
  action,
  children,
  width = "narrow",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  width?: "narrow" | "wide";
}) {
  return (
    <div className="scrollbar-thin flex h-full w-full flex-col overflow-y-auto bg-background">
      <div
        className={cn(
          "mx-auto w-full px-4 py-6 sm:px-6 sm:py-8",
          width === "narrow" ? "max-w-[620px]" : "max-w-[820px]"
        )}
      >
        <header className="mb-6 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
              {title}
            </h1>
            {description && (
              <p className="text-[13px] text-subtext">{description}</p>
            )}
          </div>
          {action}
        </header>
        {children}
      </div>
    </div>
  );
}
