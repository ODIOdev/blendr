"use client";

import { cn } from "@/lib/utils";
import { format } from "date-fns";

export type MessageItem = {
  id: string;
  body: string;
  createdAt: string;
  mine?: boolean;
  senderName?: string;
};

export function MessageThread({
  messages,
  className,
}: {
  messages: MessageItem[];
  className?: string;
}) {
  if (!messages.length) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        No messages yet.
      </p>
    );
  }

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {messages.map((m) => (
        <div
          key={m.id}
          className={cn(
            "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm",
            m.mine
              ? "ml-auto bg-blue-600 text-white"
              : "bg-muted text-foreground",
          )}
        >
          {!m.mine && m.senderName ? (
            <p className="mb-0.5 text-[11px] font-medium opacity-70">
              {m.senderName}
            </p>
          ) : null}
          <p>{m.body}</p>
          <p
            className={cn(
              "mt-1 text-[10px]",
              m.mine ? "text-white/70" : "text-muted-foreground",
            )}
          >
            {format(new Date(m.createdAt), "MMM d · h:mm a")}
          </p>
        </div>
      ))}
    </div>
  );
}
