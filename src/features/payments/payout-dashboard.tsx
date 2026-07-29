"use client";

import { useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { format } from "date-fns";
import { toast } from "sonner";

export type PayoutRow = {
  id: string;
  amount_cents: number;
  currency: string;
  status: string;
  arrival_date: string | null;
  created_at: string;
  stripe_payout_id: string | null;
};

export function BusinessPayoutDashboard({
  studioId,
  connectStatus,
  payouts,
  totals,
}: {
  studioId: string;
  connectStatus: {
    connected: boolean;
    chargesEnabled: boolean;
    payoutsEnabled: boolean;
    detailsSubmitted: boolean;
    stripeAccountId: string | null;
  };
  payouts: PayoutRow[];
  totals: {
    grossCents: number;
    feeCents: number;
    netCents: number;
    currency: string;
  };
}) {
  const [pending, startTransition] = useTransition();

  function startOnboarding() {
    startTransition(async () => {
      const create = await fetch("/api/stripe/connect/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studio_id: studioId }),
      });
      const created = await create.json();
      if (!create.ok) {
        toast.error(created.error ?? "Could not create Connect account");
        return;
      }
      const link = await fetch("/api/stripe/connect/account-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studio_id: studioId,
          return_url: `${window.location.origin}/business/payments?connected=1`,
          refresh_url: `${window.location.origin}/business/payments?refresh=1`,
        }),
      });
      const data = await link.json();
      if (!link.ok || !data.url) {
        toast.error(data.error ?? "Could not start onboarding");
        return;
      }
      window.location.href = data.url;
    });
  }

  return (
    <div className="space-y-6">
      <div className="blendr-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[var(--blendr-deep)]">
              Payouts
            </h2>
            <p className="mt-1 text-sm text-[var(--blendr-deep)]/60">
              Stripe Connect Express routes client payments to your studio after
              Blendr&apos;s platform fee.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={connectStatus.connected ? "default" : "secondary"}>
              {connectStatus.connected ? "Connected" : "Not connected"}
            </Badge>
            {connectStatus.chargesEnabled ? (
              <Badge className="bg-emerald-100 text-emerald-800">Charges on</Badge>
            ) : null}
            {connectStatus.payoutsEnabled ? (
              <Badge className="bg-emerald-100 text-emerald-800">Payouts on</Badge>
            ) : null}
          </div>
        </div>

        {!connectStatus.chargesEnabled ? (
          <Button
            className="mt-4 bg-[var(--blendr-royal)]"
            disabled={pending}
            onClick={startOnboarding}
          >
            {pending ? "Opening Stripe…" : "Complete Stripe onboarding"}
          </Button>
        ) : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <Stat
            label="Gross collected"
            value={formatMoney(totals.grossCents, totals.currency)}
          />
          <Stat
            label="Platform fees"
            value={formatMoney(totals.feeCents, totals.currency)}
          />
          <Stat
            label="Studio net"
            value={formatMoney(totals.netCents, totals.currency)}
          />
        </div>
      </div>

      <div className="blendr-card p-5">
        <h3 className="font-semibold text-[var(--blendr-deep)]">
          Recent payouts
        </h3>
        {payouts.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--blendr-deep)]/55">
            No Stripe payouts recorded yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-black/5">
            {payouts.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {formatMoney(p.amount_cents, p.currency)}
                  </p>
                  <p className="text-xs text-[var(--blendr-deep)]/50">
                    {p.arrival_date
                      ? `Arrives ${format(new Date(p.arrival_date), "MMM d, yyyy")}`
                      : format(new Date(p.created_at), "MMM d, yyyy")}
                  </p>
                </div>
                <Badge
                  className={
                    p.status === "paid"
                      ? "bg-emerald-100 text-emerald-800"
                      : p.status === "failed"
                        ? "bg-red-100 text-red-800"
                        : undefined
                  }
                >
                  {p.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[var(--blendr-mist)]/50 px-4 py-3">
      <p className="text-xs uppercase tracking-wide text-[var(--blendr-deep)]/45">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}
