import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ConversationView } from "@/features/messaging/conversation-view";
import { getConversationMessages } from "@/features/messaging/actions";

export default async function BusinessMessageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { data, error } = await getConversationMessages(id);
  if (error || !data?.conversation) notFound();

  return (
    <>
      <PageHeader
        title={data.conversation.subject ?? "Conversation"}
        description="Studio inbox"
      />
      <ConversationView
        conversationId={id}
        initialMessages={data.messages}
        currentUserId={data.currentUserId}
      />
    </>
  );
}
