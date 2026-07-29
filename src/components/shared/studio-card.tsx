import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function StudioCard({
  href,
  name,
  category,
  city,
  rating,
  imageUrl,
  className,
}: {
  href?: string;
  name: string;
  category?: string | null;
  city?: string | null;
  rating?: number | null;
  imageUrl?: string | null;
  className?: string;
}) {
  const body = (
    <article
      className={cn(
        "blendr-card overflow-hidden transition-colors hover:border-blue-500/40",
        className,
      )}
    >
      <div
        className="h-32 bg-navy-900 bg-cover bg-center"
        style={
          imageUrl
            ? { backgroundImage: `url(${imageUrl})` }
            : {
                backgroundImage:
                  "linear-gradient(135deg, var(--navy-900), var(--navy-800))",
              }
        }
      />
      <div className="p-4">
        {category ? (
          <p className="text-xs font-medium uppercase tracking-wide text-blue-600">
            {category}
          </p>
        ) : null}
        <h3 className="mt-1 font-semibold text-foreground">{name}</h3>
        <div className="mt-2 flex items-center justify-between text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {city ?? "Nearby"}
          </span>
          {rating != null ? (
            <span className="inline-flex items-center gap-1 font-medium text-foreground">
              <Star className="h-3.5 w-3.5 fill-warning text-warning" />
              {rating.toFixed(1)}
            </span>
          ) : null}
        </div>
      </div>
    </article>
  );

  return href ? <Link href={href}>{body}</Link> : body;
}
