"use client";

import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMemo, useState } from "react";

export function Calendar({
  value,
  onChange,
  markers,
  className,
}: {
  value?: Date;
  onChange?: (date: Date) => void;
  markers?: Date[];
  className?: string;
}) {
  const [cursor, setCursor] = useState(value ?? new Date());
  const selected = value ?? cursor;

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  return (
    <div className={cn("blendr-card p-4", className)}>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold">
          {format(cursor, "MMMM yyyy")}
        </p>
        <div className="flex gap-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-11 w-11"
            aria-label="Previous month"
            onClick={() => setCursor(addDays(startOfMonth(cursor), -1))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="h-11 w-11"
            aria-label="Next month"
            onClick={() => setCursor(addDays(endOfMonth(cursor), 1))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((day) => {
          const inMonth = isSameMonth(day, cursor);
          const active = isSameDay(day, selected);
          const marked = markers?.some((m) => isSameDay(m, day));
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => {
                setCursor(day);
                onChange?.(day);
              }}
              className={cn(
                "relative flex h-11 items-center justify-center rounded-xl text-sm transition-colors",
                !inMonth && "text-muted-foreground/40",
                active
                  ? "bg-blue-600 font-semibold text-white"
                  : "hover:bg-blue-100",
              )}
            >
              {format(day, "d")}
              {marked ? (
                <span
                  className={cn(
                    "absolute bottom-1.5 h-1 w-1 rounded-full",
                    active ? "bg-[var(--highlight)]" : "bg-blue-600",
                  )}
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
