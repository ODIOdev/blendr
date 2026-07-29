"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createService } from "@/features/services/actions";
import { toast } from "sonner";

export function ServiceForm({ studioId }: { studioId: string }) {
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
          const result = await createService({
            studio_id: studioId,
            name: String(fd.get("name") ?? ""),
            description: String(fd.get("description") ?? ""),
            duration_minutes: Number(fd.get("duration_minutes")),
            price_cents: Math.round(Number(fd.get("price")) * 100),
            is_active: true,
            sort_order: 0,
          });
          if (result.error) {
            setError(result.error);
            return;
          }
          toast.success("Service created");
          e.currentTarget.reset();
        });
      }}
    >
      <h3 className="font-semibold text-[var(--blendr-deep)]">Add service</h3>
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="duration_minutes">Duration (minutes)</Label>
        <Input
          id="duration_minutes"
          name="duration_minutes"
          type="number"
          min={5}
          defaultValue={45}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="price">Price (USD)</Label>
        <Input
          id="price"
          name="price"
          type="number"
          min={0}
          step="0.01"
          defaultValue={45}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={3} />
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
        {pending ? "Saving…" : "Save service"}
      </Button>
    </form>
  );
}
