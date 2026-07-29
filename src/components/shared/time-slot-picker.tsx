"use client";

import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/money";

export function TimeSlotPicker({
  slots,
  value,
  onChange,
  currency = "usd",
  className,
}: {
  slots: { id: string; label: string; available?: boolean; priceCents?: number }[];
  value?: string | null;
  onChange?: (id: string) => void;
  currency?: string;
  className?: string;
}) {
  if (!slots.length) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
        No times available for this day.
      </p>
    );
  }

  return (
    <div className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3", className)}>
      {slots.map((slot) => {
        const selected = value === slot.id;
        const disabled = slot.available === false;
        return (
          <button
            key={slot.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange?.(slot.id)}
            className={cn(
              "flex min-h-11 flex-col items-center justify-center rounded-xl border px-3 py-2 text-sm transition-colors",
              disabled && "cursor-not-allowed opacity-40",
              selected
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-border bg-surface hover:border-blue-500 hover:bg-blue-100/50",
            )}
          >
            <span className="font-medium">{slot.label}</span>
            {slot.priceCents != null ? (
              <span
                className={cn(
                  "text-xs",
                  selected ? "text-white/80" : "text-muted-foreground",
                )}
              >
                {formatMoney(slot.priceCents, currency)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
