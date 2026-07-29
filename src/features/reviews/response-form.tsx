"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { respondToReview } from "@/features/reviews/actions";
import { toast } from "sonner";

export function ReviewResponseForm({ reviewId }: { reviewId: string }) {
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="mt-3 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await respondToReview({
            review_id: reviewId,
            body,
          });
          if (result.error) {
            toast.error(result.error);
            return;
          }
          toast.success("Response saved");
          setBody("");
        });
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Respond publicly…"
        rows={2}
      />
      <Button type="submit" size="sm" disabled={pending} className="min-h-11">
        {pending ? "Saving…" : "Post response"}
      </Button>
    </form>
  );
}
