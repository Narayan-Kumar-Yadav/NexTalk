import type { Metadata } from "next";
import { RequestsPanel } from "@/components/requests/requests-panel";

export const metadata: Metadata = { title: "Requests" };

export default function RequestsPage() {
  return <RequestsPanel />;
}
