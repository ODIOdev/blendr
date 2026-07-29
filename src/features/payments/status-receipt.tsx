import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { format } from "date-fns";

export function PaymentStatusScreen({
  status,
  amountCents,
  currency = "usd",
  kind,
  message,
}: {
  status: string;
  amountCents?: number | null;
  currency?: string;
  kind?: string;
  message?: string;
}) {
  const tone =
    status === "succeeded"
      ? "bg-emerald-50 text-emerald-800"
      : status === "failed" || status === "cancelled"
        ? "bg-red-50 text-red-800"
        : "bg-amber-50 text-amber-900";

  return (
    <div className="blendr-card mx-auto max-w-md p-6 text-center">
      <Badge className={tone}>{status.replaceAll("_", " ")}</Badge>
      <h1 className="mt-4 text-2xl font-semibold text-[var(--blendr-deep)]">
        {kind === "tip" ? "Tip payment" : "Payment status"}
      </h1>
      {amountCents != null ? (
        <p className="mt-2 text-lg font-medium">
          {formatMoney(amountCents, currency)}
        </p>
      ) : null}
      <p className="mt-3 text-sm text-[var(--blendr-deep)]/60">
        {message ??
          "Final confirmation is based on Stripe webhooks. This screen is informational only."}
      </p>
    </div>
  );
}

export function ReceiptScreen({
  receipt,
}: {
  receipt: {
    id: string;
    studioName: string;
    amountCents: number;
    applicationFeeCents: number;
    currency: string;
    status: string;
    kind: string;
    createdAt: string;
    appointmentId?: string | null;
  };
}) {
  return (
    <article className="blendr-card mx-auto max-w-lg p-6">
      <p className="text-xs uppercase tracking-wide text-[var(--blendr-deep)]/45">
        Receipt
      </p>
      <h1 className="mt-2 text-2xl font-semibold">{receipt.studioName}</h1>
      <p className="mt-1 text-sm text-[var(--blendr-deep)]/55">
        {format(new Date(receipt.createdAt), "MMM d, yyyy · h:mm a")}
      </p>
      <dl className="mt-6 space-y-2 text-sm">
        <Row label="Payment ID" value={receipt.id.slice(0, 8)} />
        <Row label="Type" value={receipt.kind.replaceAll("_", " ")} />
        <Row label="Status" value={receipt.status.replaceAll("_", " ")} />
        <Row
          label="Amount"
          value={formatMoney(receipt.amountCents, receipt.currency)}
        />
        <Row
          label="Platform fee"
          value={formatMoney(receipt.applicationFeeCents, receipt.currency)}
        />
        {receipt.appointmentId ? (
          <Row label="Appointment" value={receipt.appointmentId.slice(0, 8)} />
        ) : null}
      </dl>
    </article>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-black/5 py-2">
      <dt className="text-[var(--blendr-deep)]/55">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
