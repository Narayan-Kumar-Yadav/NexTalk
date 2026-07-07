import type { Metadata } from "next";
import { EmptyPanel } from "@/components/shell/empty-panel";

export const metadata: Metadata = { title: "Chats" };

// Sidebar is rendered by the chat layout; this slot is the desktop empty state.
export default function ChatIndexPage() {
  return <EmptyPanel />;
}
