"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { writeToBin } from "@/lib/internal-db/dataBins";

export function DataBinDemoForm({ onSaved }: { onSaved?: () => void | Promise<void> }) {
  const [label, setLabel] = useState("");
  const [value, setValue] = useState("");
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        await writeToBin(
          "demo_inputs",
          { label: label.trim(), value: value.trim() },
          "demo-form",
        );
        setLabel("");
        setValue("");
        setMessage("Saved to demo_inputs bin.");
        await onSaved?.();
      } catch (err) {
        setMessage(err instanceof Error ? err.message : "Save failed");
      }
    });
  }

  return (
    <section className="blendr-card space-y-4 p-5">
      <div>
        <h3 className="font-semibold">Demo capture form</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Quick write path into the internal database — hooks storage writes on submit.
        </p>
      </div>
      <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="demo-label">Label</Label>
          <Input
            id="demo-label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="demo-value">Value</Label>
          <Textarea
            id="demo-value"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            rows={2}
            required
          />
        </div>
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" disabled={pending}>
            {pending ? "Writing…" : "Write to storage"}
          </Button>
          {message ? (
            <p className="text-sm text-muted-foreground">{message}</p>
          ) : null}
        </div>
      </form>
    </section>
  );
}
