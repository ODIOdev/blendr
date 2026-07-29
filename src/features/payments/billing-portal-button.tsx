"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function BillingPortalButton() {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const res = await fetch("/api/stripe/subscription/portal", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          });
          const data = await res.json();
          if (!res.ok || !data.url) {
            toast.error(data.error ?? "Could not open billing portal");
            return;
          }
          window.location.href = data.url;
        });
      }}
    >
      {pending ? "Opening…" : "Manage Blendr subscription"}
    </Button>
  );
}
