import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { listMyConversations } from "@/features/messaging/actions";
import { rel } from "@/lib/supabase/rel";

export default async function BusinessMessagesPage() {
  const { data, error } = await listMyConversations();

  return (
    <>
      <PageHeader title="Messages" description="Client conversations." />
      {error ? (
        <EmptyState title="Couldn’t load messages" description={error} />
      ) : !data.length ? (
        <EmptyState
          title="No messages yet"
          description="Client conversations appear here."
        />
      ) : (
        <ul className="space-y-2">
          {data.map((c) => {
            const studio = rel<{ name: string } | null>(c.studios);
            return (
              <li key={c.id}>
                <Link
                  href={`/business/messages/${c.id}`}
                  className="blendr-card flex min-h-14 items-center justify-between gap-3 p-4 hover:border-blue-500/40"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {c.subject ?? "Conversation"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {studio?.name}
                    </p>
                  </div>
                  {c.last_message_at ? (
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(c.last_message_at), {
                        addSuffix: true,
                      })}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
