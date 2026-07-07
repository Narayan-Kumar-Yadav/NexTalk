import { ChatInfoDashboard } from "@/components/chat/chat-info-dashboard";

export default async function ChatInfoPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = await params;
  return <ChatInfoDashboard chatId={chatId} />;
}
