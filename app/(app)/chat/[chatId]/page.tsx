import { ChatWindow } from "@/components/chat/chat-window";

export default async function ChatDetailPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = await params;
  return <ChatWindow chatId={chatId} />;
}
