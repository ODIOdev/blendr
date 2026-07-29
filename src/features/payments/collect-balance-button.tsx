"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { CheckoutSheet } from "@/features/payments/checkout-sheet";
import { toast } from "sonner";

/** Collect remaining balance via PaymentIntent + Checkout sheet. */
export function CollectBalanceButton({
  studioId,
  appointmentId,
  amountHintCents,
  currency = "usd",
}: {
  studioId: string;
  appointmentId: string;
  amountHintCents?: number;
  currency?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [amountCents, setAmountCents] = useState(amountHintCents ?? 0);

  function start() {
    startTransition(async () => {
      const res = await fetch("/api/stripe/payment-intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studio_id: studioId,
          appointment_id: appointmentId,
          collect_balance: true,
          kind: "balance",
          idempotency_key: `balance_${appointmentId}_${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Could not start payment");
        return;
      }
      if (data.free) {
        toast.success("No balance due");
        return;
      }
      setClientSecret(data.clientSecret);
      setAmountCents(data.amountCents ?? amountHintCents ?? 0);
      setOpen(true);
    });
  }

  return (
    <>
      <Button
        size="sm"
        className="bg-[var(--blendr-royal)]"
        disabled={pending}
        onClick={start}
      >
        {pending ? "Preparing…" : "Collect balance"}
      </Button>
      <CheckoutSheet
        open={open}
        onOpenChange={setOpen}
        clientSecret={clientSecret}
        amountCents={amountCents}
        currency={currency}
        title="Collect remaining balance"
      />
    </>
  );
}
