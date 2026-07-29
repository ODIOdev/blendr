"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClientRecord } from "@/features/clients/actions";
import { toast } from "sonner";

export function ClientForm({ studioId }: { studioId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="blendr-card space-y-4 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setError(null);
        startTransition(async () => {
          const result = await createClientRecord({
            studio_id: studioId,
            full_name: String(fd.get("full_name") ?? ""),
            email: String(fd.get("email") ?? ""),
            phone: String(fd.get("phone") ?? ""),
            notes: String(fd.get("notes") ?? ""),
          });
          if (result.error) {
            setError(result.error);
            return;
          }
          toast.success("Client added");
          e.currentTarget.reset();
        });
      }}
    >
      <h3 className="font-semibold text-[var(--blendr-deep)]">Add client</h3>
      <div className="space-y-2">
        <Label htmlFor="full_name">Name</Label>
        <Input id="full_name" name="full_name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Phone</Label>
        <Input id="phone" name="phone" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" rows={3} />
      </div>
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        disabled={pending}
        className="w-full bg-[var(--blendr-royal)]"
      >
        {pending ? "Saving…" : "Save client"}
      </Button>
    </form>
  );
}
