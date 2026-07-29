"use client";

import { useState, useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/lib/money";
import { toast } from "sonner";

export function RefundConfirmationDialog({
  studioId,
  paymentIntentId,
  maxAmountCents,
  currency = "usd",
  onRefunded,
}: {
  studioId: string;
  paymentIntentId: string;
  maxAmountCents: number;
  currency?: string;
  onRefunded?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState((maxAmountCents / 100).toFixed(2));
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(full: boolean) {
    startTransition(async () => {
      const cents = full
        ? undefined
        : Math.min(maxAmountCents, Math.round(Number(amount) * 100));
      const res = await fetch("/api/stripe/refund", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studio_id: studioId,
          payment_intent_id: paymentIntentId,
          amount_cents: cents,
          reason,
          idempotency_key: `refund_${paymentIntentId}_${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Refund failed");
        return;
      }
      toast.success(
        `Refunded ${formatMoney(data.amountCents ?? cents ?? maxAmountCents, currency)}`,
      );
      setOpen(false);
      onRefunded?.();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          Refund
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm refund</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-sm text-[var(--blendr-deep)]/65">
            Max refundable: {formatMoney(maxAmountCents, currency)}. Refunds are
            finalized by Stripe webhooks.
          </p>
          <div className="space-y-2">
            <Label>Partial amount (USD)</Label>
            <Input
              type="number"
              min={0.5}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Reason</Label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => submit(false)}
            >
              Partial refund
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => submit(true)}
            >
              Full refund
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
