import type { Timestamp } from "firebase/firestore";

function toDate(ts: Timestamp | null | undefined): Date | null {
  if (!ts) return null;
  try {
    return ts.toDate();
  } catch {
    return null;
  }
}

/** "9:04 PM" — used on message bubbles. */
export function formatTime(ts: Timestamp | null | undefined): string {
  const d = toDate(ts);
  if (!d) return "";
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/** Compact relative label for chat-list rows: time today, "Yesterday", date. */
export function formatChatTimestamp(ts: Timestamp | null | undefined): string {
  const d = toDate(ts);
  if (!d) return "";
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";

  const withinWeek = now.getTime() - d.getTime() < 6 * 864e5;
  if (withinWeek) return d.toLocaleDateString(undefined, { weekday: "short" });

  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** Date divider label between message groups. */
export function formatDayDivider(ts: Timestamp | null | undefined): string {
  const d = toDate(ts);
  if (!d) return "";
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  
  const diffTime = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffTime / 86400000);
  if (diffDays >= 0 && diffDays < 7) {
    return d.toLocaleDateString(undefined, { weekday: "long" });
  }

  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: d.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
}

/** "last seen 5m ago" style presence label. */
export function formatLastSeen(ts: Timestamp | null | undefined): string {
  const d = toDate(ts);
  if (!d) return "offline";
  const diff = Date.now() - d.getTime();
  if (diff < 60_000) return "last seen just now";
  if (diff < 3_600_000) return `last seen ${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `last seen ${Math.floor(diff / 3_600_000)}h ago`;
  return `last seen ${formatChatTimestamp(ts)}`;
}

export function dayKey(ts: Timestamp | null | undefined): string {
  const d = toDate(ts);
  return d ? d.toDateString() : "pending";
}
