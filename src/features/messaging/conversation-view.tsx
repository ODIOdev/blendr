"use client";

import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { MessageThread, type MessageItem } from "@/components/shared/message-thread";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendMessage } from "@/features/messaging/actions";
import { toast } from "sonner";

export function ConversationView({
  conversationId,
  initialMessages,
  currentUserId,
  title,
}: {
  conversationId: string;
  initialMessages: {
    id: string;
    body: string;
    sender_id: string | null;
    created_at: string;
  }[];
  currentUserId: string;
  title?: string;
}) {
  const [messages, setMessages] = useState(initialMessages);
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const row = payload.new as {
            id: string;
            body: string;
            sender_id: string | null;
            created_at: string;
          };
          setMessages((prev) =>
            prev.some((m) => m.id === row.id) ? prev : [...prev, row],
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [conversationId]);

  const thread: MessageItem[] = messages.map((m) => ({
    id: m.id,
    body: m.body,
    createdAt: m.created_at,
    mine: m.sender_id === currentUserId,
  }));

  return (
    <div className="flex h-[min(70vh,640px)] flex-col">
      {title ? (
        <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      ) : null}
      <div className="flex-1 overflow-y-auto rounded-xl border border-border bg-surface p-4">
        <MessageThread messages={thread} />
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!body.trim()) return;
          startTransition(async () => {
            const result = await sendMessage({
              conversation_id: conversationId,
              body,
            });
            if (result.error) {
              toast.error(result.error);
              return;
            }
            setBody("");
          });
        }}
      >
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write a message…"
          className="min-h-11 resize-none"
          rows={2}
        />
        <Button
          type="submit"
          disabled={pending || !body.trim()}
          className="min-h-11 self-end bg-blue-600"
        >
          Send
        </Button>
      </form>
    </div>
  );
}
