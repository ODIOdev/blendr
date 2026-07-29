import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { listMyConversations } from "@/features/messaging/actions";

export default async function StaffMessagesPage() {
  const { data, error } = await listMyConversations();

  return (
    <>
      <PageHeader title="Messages" description="Studio conversations." />
      {error ? (
        <EmptyState title="Couldn’t load messages" description={error} />
      ) : !data.length ? (
        <EmptyState title="No messages yet" description="Inbox is empty." />
      ) : (
        <ul className="space-y-2">
          {data.map((c) => (
            <li key={c.id}>
              <Link
                href={`/staff/messages/${c.id}`}
                className="blendr-card flex min-h-14 items-center justify-between gap-3 p-4"
              >
                <p className="truncate font-medium">
                  {c.subject ?? "Conversation"}
                </p>
                {c.last_message_at ? (
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(c.last_message_at), {
                      addSuffix: true,
                    })}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
