import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * NexTalk wordmark. The mark is a chat-tail square — drawn inline so it
 * inherits currentColor and never ships as an asset.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={cn("h-6 w-6", className)}
    >
      <path
        d="M4 8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H9.5L5.7 20.9c-.8.6-1.7 0-1.7-.9V8Z"
        className="fill-primary"
      />
      <path
        d="M8.5 9.5h7M8.5 13h4.5"
        stroke="hsl(var(--primary-foreground))"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({
  className,
  href = "/",
}: {
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 focus-ring rounded-md",
        className
      )}
    >
      <LogoMark />
      <span className="font-display text-[17px] font-semibold tracking-tight text-foreground">
        NexTalk
      </span>
    </Link>
  );
}
