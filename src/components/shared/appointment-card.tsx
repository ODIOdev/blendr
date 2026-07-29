import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export function AppointmentCard({
  href,
  title,
  subtitle,
  startsAtLabel,
  status,
  amountCents,
  currency = "usd",
  actions,
  className,
}: {
  href?: string;
  title: string;
  subtitle?: string | null;
  startsAtLabel: string;
  status: string;
  amountCents?: number | null;
  currency?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  const body = (
    <article className={cn("blendr-card p-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{startsAtLabel}</p>
          <h3 className="mt-1 font-semibold text-foreground">{title}</h3>
          {subtitle ? (
            <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
        <Badge variant="secondary" className="capitalize">
          {status.replaceAll("_", " ")}
        </Badge>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {amountCents != null ? (
          <p className="text-sm font-medium">
            {formatMoney(amountCents, currency)}
          </p>
        ) : (
          <span />
        )}
        {actions}
      </div>
    </article>
  );

  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}
