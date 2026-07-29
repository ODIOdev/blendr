import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export function PaymentCard({
  label,
  amountCents,
  currency = "usd",
  status,
  dateLabel,
  feeCents,
  className,
}: {
  label: string;
  amountCents: number;
  currency?: string;
  status: string;
  dateLabel?: string;
  feeCents?: number | null;
  className?: string;
}) {
  return (
    <article className={cn("blendr-card p-4", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-foreground">{label}</p>
          {dateLabel ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{dateLabel}</p>
          ) : null}
        </div>
        <Badge variant="secondary" className="capitalize">
          {status.replaceAll("_", " ")}
        </Badge>
      </div>
      <div className="mt-3 flex items-end justify-between">
        <p className="text-lg font-semibold">
          {formatMoney(amountCents, currency)}
        </p>
        {feeCents != null ? (
          <p className="text-xs text-muted-foreground">
            Fee {formatMoney(feeCents, currency)}
          </p>
        ) : null}
      </div>
    </article>
  );
}
