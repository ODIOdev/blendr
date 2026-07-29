"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { createReview } from "@/features/reviews/actions";
import { toast } from "sonner";

export function ReviewForm({ appointmentId }: { appointmentId: string }) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="blendr-card space-y-3 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await createReview({
            appointment_id: appointmentId,
            rating,
            body,
          });
          if (result.error) {
            toast.error(result.error);
            return;
          }
          toast.success("Review submitted");
          setBody("");
        });
      }}
    >
      <div>
        <Label>Rating</Label>
        <div className="mt-2 flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={`flex h-11 w-11 items-center justify-center rounded-xl border text-sm font-semibold ${
                rating === n
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-border"
              }`}
              onClick={() => setRating(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="review-body">Review</Label>
        <Textarea
          id="review-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="How was your visit?"
        />
      </div>
      <Button type="submit" disabled={pending} className="min-h-11 bg-blue-600">
        {pending ? "Submitting…" : "Submit review"}
      </Button>
    </form>
  );
}
