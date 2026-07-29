import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { ConversationView } from "@/features/messaging/conversation-view";
import { getConversationMessages } from "@/features/messaging/actions";
import { rel } from "@/lib/supabase/rel";

export default async function ClientMessageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { data, error } = await getConversationMessages(id);
  if (error || !data?.conversation) notFound();

  const studio = rel<{ name: string } | null>(data.conversation.studios);

  return (
    <>
      <PageHeader
        title={data.conversation.subject ?? studio?.name ?? "Conversation"}
        description={studio?.name}
      />
      <ConversationView
        conversationId={id}
        initialMessages={data.messages}
        currentUserId={data.currentUserId}
      />
    </>
  );
}
