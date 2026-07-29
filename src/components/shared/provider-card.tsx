import Link from "next/link";
import { Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function ProviderCard({
  href,
  name,
  title,
  studioName,
  rating,
  reviewCount,
  imageUrl,
  className,
}: {
  href?: string;
  name: string;
  title?: string | null;
  studioName?: string | null;
  rating?: number | null;
  reviewCount?: number | null;
  imageUrl?: string | null;
  className?: string;
}) {
  const body = (
    <article
      className={cn(
        "blendr-card flex items-center gap-3 p-4 transition-colors hover:border-blue-500/40",
        className,
      )}
    >
      <Avatar className="h-12 w-12">
        {imageUrl ? <AvatarImage src={imageUrl} alt={name} /> : null}
        <AvatarFallback className="bg-blue-100 font-semibold text-blue-600">
          {name.slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-semibold text-foreground">{name}</h3>
        <p className="truncate text-sm text-muted-foreground">
          {[title, studioName].filter(Boolean).join(" · ")}
        </p>
        {rating != null ? (
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium">
            <Star className="h-3.5 w-3.5 fill-warning text-warning" />
            {rating.toFixed(1)}
            {reviewCount != null ? (
              <span className="text-muted-foreground">({reviewCount})</span>
            ) : null}
          </p>
        ) : null}
      </div>
    </article>
  );

  return href ? <Link href={href}>{body}</Link> : body;
}
