import { Check, CheckCheck, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types/chat";

/**
 * WhatsApp-style receipt state for messages *I* sent:
 *   pending  → clock
 *   sent     → single check
 *   delivered→ double check (muted)
 *   seen     → double check (primary)
 */
export function MessageTicks({
  message,
  className,
}: {
  message: ChatMessage;
  className?: string;
}) {
  if (message.pending || !message.createdAt) {
    return <Clock className={cn("h-3 w-3 opacity-70", className)} aria-label="Sending" />;
  }
  if (message.seenAt) {
    return (
      <CheckCheck
        className={cn("h-3.5 w-3.5 text-sky-300 dark:text-sky-400 animate-in zoom-in-75 duration-200", className)}
        aria-label="Seen"
      />
    );
  }
  if (message.deliveredAt) {
    return (
      <CheckCheck
        className={cn("h-3.5 w-3.5 opacity-75 animate-in zoom-in-75 duration-200", className)}
        aria-label="Delivered"
      />
    );
  }
  return <Check className={cn("h-3.5 w-3.5 opacity-75 animate-in zoom-in-75 duration-200", className)} aria-label="Sent" />;
}
