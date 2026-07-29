"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { AppointmentActions } from "@/features/bookings/appointment-actions";
import { formatMoney } from "@/lib/money";
import { formatSlot, formatTime } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type CalendarAppointment = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: string;
  total_cents: number | null;
  currency: string;
  client_name: string;
  service_names: string[];
  staff_name: string;
  studio_id: string;
};

type View = "day" | "week" | "month" | "agenda";

export function BookingCalendar({
  appointments,
  studioId,
  loading,
  error,
  basePath = "/business/appointments",
}: {
  appointments: CalendarAppointment[];
  studioId: string;
  loading?: boolean;
  error?: string | null;
  basePath?: string;
}) {
  const [view, setView] = useState<View>("week");
  const [cursor, setCursor] = useState(new Date());
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = appointments.find((a) => a.id === selectedId) ?? null;

  const days = useMemo(() => {
    if (view === "day") return [cursor];
    if (view === "week") {
      const start = startOfWeek(cursor);
      return eachDayOfInterval({ start, end: endOfWeek(cursor) });
    }
    if (view === "month") {
      const start = startOfWeek(startOfMonth(cursor));
      const end = endOfWeek(endOfMonth(cursor));
      return eachDayOfInterval({ start, end });
    }
    return eachDayOfInterval({
      start: startOfDaySafe(cursor),
      end: addDays(cursor, 13),
    });
  }, [view, cursor]);

  function apptsForDay(day: Date) {
    return appointments
      .filter((a) => isSameDay(parseISO(a.starts_at), day))
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1">
          {(["day", "week", "month", "agenda"] as View[]).map((v) => (
            <Button
              key={v}
              size="sm"
              variant={view === v ? "default" : "outline"}
              className={view === v ? "bg-[var(--blendr-royal)]" : undefined}
              onClick={() => setView(v)}
            >
              {v === "agenda" ? "Mobile agenda" : v[0]!.toUpperCase() + v.slice(1)}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setCursor((c) =>
                view === "month" ? addMonths(c, -1) : addDays(c, view === "day" ? -1 : -7),
              )
            }
          >
            Prev
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setCursor(new Date())}>
            Today
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setCursor((c) =>
                view === "month" ? addMonths(c, 1) : addDays(c, view === "day" ? 1 : 7),
              )
            }
          >
            Next
          </Button>
        </div>
      </div>

      <p className="text-sm font-medium text-[var(--blendr-deep)]">
        {view === "month"
          ? format(cursor, "MMMM yyyy")
          : view === "day"
            ? format(cursor, "EEEE, MMM d")
            : `${format(days[0]!, "MMM d")} – ${format(days[days.length - 1]!, "MMM d, yyyy")}`}
      </p>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : null}

      {!loading && !appointments.length ? (
        <div className="rounded-xl border border-dashed border-black/10 px-4 py-12 text-center">
          <p className="font-medium text-[var(--blendr-deep)]">No appointments</p>
          <p className="mt-1 text-sm text-[var(--blendr-deep)]/55">
            Share your booking link to fill the calendar.
          </p>
        </div>
      ) : null}

      {!loading && view === "month" ? (
        <div className="grid grid-cols-7 gap-1">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div
              key={d}
              className="px-1 py-2 text-center text-[10px] font-semibold uppercase text-[var(--blendr-deep)]/45"
            >
              {d}
            </div>
          ))}
          {days.map((day) => {
            const list = apptsForDay(day);
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => {
                  setCursor(day);
                  setView("day");
                }}
                className={cn(
                  "min-h-20 rounded-lg border border-black/5 p-1.5 text-left",
                  !isSameMonth(day, cursor) && "opacity-40",
                  isSameDay(day, new Date()) && "border-[var(--blendr-royal)]",
                )}
              >
                <span className="text-xs font-medium">{format(day, "d")}</span>
                <div className="mt-1 space-y-0.5">
                  {list.slice(0, 3).map((a) => (
                    <div
                      key={a.id}
                      className="truncate rounded bg-[var(--blendr-royal)]/10 px-1 text-[10px] text-[var(--blendr-royal)]"
                    >
                      {formatTime(parseISO(a.starts_at))}
                    </div>
                  ))}
                  {list.length > 3 ? (
                    <span className="text-[10px] text-[var(--blendr-deep)]/45">
                      +{list.length - 3}
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      ) : null}

      {!loading && (view === "day" || view === "week") ? (
        <div
          className={cn(
            "grid gap-3",
            view === "week" ? "md:grid-cols-7" : "grid-cols-1",
          )}
        >
          {days.map((day) => {
            const list = apptsForDay(day);
            return (
              <div key={day.toISOString()} className="blendr-card min-h-40 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--blendr-deep)]/50">
                  {format(day, "EEE d")}
                </p>
                <div className="mt-2 space-y-2">
                  {!list.length ? (
                    <p className="text-xs text-[var(--blendr-deep)]/40">Free</p>
                  ) : (
                    list.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setSelectedId(a.id)}
                        className="w-full rounded-lg border border-black/5 bg-white p-2 text-left hover:border-[var(--blendr-royal)]/40"
                      >
                        <p className="text-xs text-[var(--blendr-deep)]/55">
                          {formatTime(parseISO(a.starts_at))}
                        </p>
                        <p className="truncate text-sm font-medium">
                          {a.client_name}
                        </p>
                        <Badge variant="secondary" className="mt-1 text-[10px]">
                          {a.status.replaceAll("_", " ")}
                        </Badge>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {!loading && view === "agenda" ? (
        <div className="space-y-2 md:hidden">
          {days.flatMap((day) =>
            apptsForDay(day).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedId(a.id)}
                className="blendr-card flex w-full items-start justify-between gap-3 p-4 text-left"
              >
                <div>
                  <p className="text-sm text-[var(--blendr-deep)]/55">
                    {formatSlot(parseISO(a.starts_at))}
                  </p>
                  <p className="font-semibold">{a.client_name}</p>
                  <p className="text-sm text-[var(--blendr-deep)]/60">
                    {a.service_names[0] ?? "Service"} · {a.staff_name}
                  </p>
                </div>
                <Badge variant="secondary">
                  {a.status.replaceAll("_", " ")}
                </Badge>
              </button>
            )),
          )}
          {/* Desktop agenda also */}
          <div className="hidden space-y-2 md:block">
            {appointments
              .slice()
              .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
              .map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  className="blendr-card flex w-full items-start justify-between gap-3 p-4 text-left"
                >
                  <div>
                    <p className="text-sm text-[var(--blendr-deep)]/55">
                      {formatSlot(parseISO(a.starts_at))}
                    </p>
                    <p className="font-semibold">{a.client_name}</p>
                    <p className="text-sm text-[var(--blendr-deep)]/60">
                      {a.service_names.join(", ") || "Service"} · {a.staff_name}
                    </p>
                  </div>
                  <Badge variant="secondary">
                    {a.status.replaceAll("_", " ")}
                  </Badge>
                </button>
              ))}
          </div>
        </div>
      ) : null}

      <AppointmentDrawer
        appointment={selected}
        studioId={studioId}
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        detailsHref={
          selected ? `${basePath}/${selected.id}` : undefined
        }
      />
    </div>
  );
}

function AppointmentDrawer({
  appointment,
  studioId,
  open,
  onOpenChange,
  detailsHref,
}: {
  appointment: CalendarAppointment | null;
  studioId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detailsHref?: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Appointment</SheetTitle>
        </SheetHeader>
        {appointment ? (
          <div className="mt-6 space-y-4">
            <div>
              <p className="text-sm text-[var(--blendr-deep)]/55">
                {formatSlot(parseISO(appointment.starts_at))}
              </p>
              <h3 className="mt-1 text-xl font-semibold">
                {appointment.client_name}
              </h3>
              <p className="text-sm text-[var(--blendr-deep)]/65">
                {appointment.service_names.join(", ") || "Service"}
              </p>
              <p className="text-sm text-[var(--blendr-deep)]/55">
                with {appointment.staff_name}
              </p>
            </div>
            <Badge variant="secondary">
              {appointment.status.replaceAll("_", " ")}
            </Badge>
            {appointment.total_cents != null ? (
              <p className="text-sm">
                Total{" "}
                {formatMoney(appointment.total_cents, appointment.currency)}
              </p>
            ) : null}
            <AppointmentActions
              appointmentId={appointment.id}
              studioId={studioId}
              status={appointment.status}
            />
            {detailsHref ? (
              <Button asChild variant="outline" className="w-full">
                <Link href={detailsHref}>Open details</Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function startOfDaySafe(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
