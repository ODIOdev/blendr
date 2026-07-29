"use client";

import { cn } from "@/lib/utils";

export function OnboardingProgress({
  step,
  total,
  label,
}: {
  step: number;
  total: number;
  label?: string;
}) {
  const pct = Math.min(100, Math.round((step / total) * 100));

  return (
    <div className="mb-6">
      <div className="mb-2 flex items-center justify-between text-xs text-[var(--blendr-deep)]/55">
        <span>{label ?? `Step ${step} of ${total}`}</span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-black/10">
        <div
          className={cn(
            "h-full rounded-full bg-[var(--blendr-royal)] transition-all duration-300",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function OnboardingShell({
  children,
  title,
  description,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="mx-auto w-full max-w-xl">
      <h1
        className="text-2xl font-semibold tracking-tight text-[var(--blendr-deep)]"
        style={{ fontFamily: "var(--font-display)" }}
      >
        {title}
      </h1>
      {description ? (
        <p className="mt-2 text-sm text-[var(--blendr-deep)]/60">{description}</p>
      ) : null}
      <div className="mt-6">{children}</div>
    </div>
  );
}

export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function defaultWeeklyHours() {
  return Array.from({ length: 7 }, (_, day_of_week) => ({
    day_of_week,
    is_closed: day_of_week === 0 || day_of_week === 6,
    start_time: "09:00",
    end_time: "17:00",
  }));
}
