import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export function ServiceCard({
  href,
  name,
  description,
  durationMinutes,
  priceCents,
  currency = "usd",
  category,
  className,
}: {
  href?: string;
  name: string;
  description?: string | null;
  durationMinutes?: number | null;
  priceCents: number;
  currency?: string;
  category?: string | null;
  className?: string;
}) {
  const body = (
    <article
      className={cn(
        "blendr-card flex h-full flex-col p-4 transition-colors hover:border-blue-500/40",
        className,
      )}
    >
      {category ? (
        <Badge variant="secondary" className="mb-2 w-fit">
          {category}
        </Badge>
      ) : null}
      <h3 className="font-semibold text-foreground">{name}</h3>
      {description ? (
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
          {description}
        </p>
      ) : null}
      <div className="mt-auto flex items-center justify-between pt-4 text-sm">
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          {durationMinutes ?? 0} min
        </span>
        <span className="font-semibold text-foreground">
          {formatMoney(priceCents, currency)}
        </span>
      </div>
    </article>
  );

  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}
