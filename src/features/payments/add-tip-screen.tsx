"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CheckoutSheet } from "@/features/payments/checkout-sheet";
import { formatMoney } from "@/lib/money";
import { toast } from "sonner";

const PRESETS = [10, 15, 20, 25] as const;

export function AddTipScreen({
  appointmentId,
  baseAmountCents,
  currency = "usd",
}: {
  appointmentId: string;
  baseAmountCents: number;
  currency?: string;
}) {
  const router = useRouter();
  const [percent, setPercent] = useState<(typeof PRESETS)[number] | "custom" | "none">(
    15,
  );
  const [customCents, setCustomCents] = useState("");
  const [pending, startTransition] = useTransition();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [chargeCents, setChargeCents] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);

  const amountCents = useMemo(() => {
    if (percent === "none") return 0;
    if (percent === "custom") return Math.max(0, Math.round(Number(customCents) * 100) || 0);
    return Math.round((baseAmountCents * percent) / 100);
  }, [percent, customCents, baseAmountCents]);

  function submit() {
    if (percent === "none") {
      toast.message("No tip selected");
      return;
    }
    startTransition(async () => {
      const res = await fetch("/api/stripe/tip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appointment_id: appointmentId,
          tip_percent: typeof percent === "number" ? percent : undefined,
          amount_cents: percent === "custom" ? amountCents : undefined,
          no_tip: false,
          idempotency_key: `tip_${appointmentId}_${crypto.randomUUID()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Tip failed");
        return;
      }
      if (data.clientSecret) {
        setClientSecret(data.clientSecret);
        setChargeCents(data.amountCents ?? amountCents);
        setSheetOpen(true);
      } else {
        toast.success("Tip recorded");
        router.push(`/payments/status?tip=${data.tip?.id ?? ""}`);
      }
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-[var(--blendr-deep)]">Add a tip</h2>
        <p className="text-sm text-[var(--blendr-deep)]/60">
          Based on {formatMoney(baseAmountCents, currency)}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {PRESETS.map((p) => (
          <Button
            key={p}
            type="button"
            variant={percent === p ? "default" : "outline"}
            className={percent === p ? "bg-[var(--blendr-royal)]" : undefined}
            onClick={() => setPercent(p)}
          >
            {p}%
          </Button>
        ))}
        <Button
          type="button"
          variant={percent === "custom" ? "default" : "outline"}
          className={percent === "custom" ? "bg-[var(--blendr-royal)]" : undefined}
          onClick={() => setPercent("custom")}
        >
          Custom
        </Button>
        <Button
          type="button"
          variant={percent === "none" ? "default" : "outline"}
          onClick={() => setPercent("none")}
        >
          No tip
        </Button>
      </div>

      {percent === "custom" ? (
        <div className="space-y-2">
          <Label>Custom amount (USD)</Label>
          <Input
            type="number"
            min={1}
            step="0.01"
            value={customCents}
            onChange={(e) => setCustomCents(e.target.value)}
          />
        </div>
      ) : null}

      <p className="text-sm font-medium">
        Tip total: {formatMoney(amountCents, currency)}
      </p>

      <Button
        className="w-full bg-[var(--blendr-royal)]"
        disabled={pending || (percent !== "none" && amountCents < 100)}
        onClick={submit}
      >
        {pending ? "Preparing…" : percent === "none" ? "Skip tip" : "Continue"}
      </Button>

      <CheckoutSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        clientSecret={clientSecret}
        amountCents={chargeCents}
        currency={currency}
        title="Pay tip"
        onPaid={() => router.push("/payments/status?kind=tip")}
      />
    </div>
  );
}
