import { Star } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function ReviewCard({
  author,
  rating,
  body,
  dateLabel,
  className,
}: {
  author: string;
  rating: number;
  body: string;
  dateLabel?: string;
  className?: string;
}) {
  return (
    <article className={cn("blendr-card p-4", className)}>
      <div className="flex items-center gap-3">
        <Avatar className="h-9 w-9">
          <AvatarFallback className="bg-blue-100 text-xs font-semibold text-blue-600">
            {author.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{author}</p>
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={cn(
                  "h-3.5 w-3.5",
                  i < rating
                    ? "fill-warning text-warning"
                    : "text-border",
                )}
              />
            ))}
            {dateLabel ? (
              <span className="ml-1 text-xs text-muted-foreground">
                {dateLabel}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{body}</p>
    </article>
  );
}
