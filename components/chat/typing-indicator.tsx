"use client";

import * as React from "react";

/**
 * Three-dot typing wave animation shown when the other user is composing.
 * Keyframes live in globals.css (.typing-dot) — no inline <style> injection.
 * aria-live="polite" ensures screen readers announce appearance/disappearance.
 */
export function TypingIndicator() {
  return (
    <div
      className="mt-2 flex justify-start animate-in fade-in slide-in-from-bottom-2 duration-200"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-label="The other person is typing"
    >
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-muted px-4 py-2.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="typing-dot h-1.5 w-1.5 rounded-full bg-subtext"
            style={{ animationDelay: `${i * 160}ms` }}
            aria-hidden="true"
          />
        ))}
      </div>
    </div>
  );
}
