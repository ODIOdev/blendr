"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatMoney } from "@/lib/money";
import { format } from "date-fns";

export type AppointmentDrawerData = {
  id: string;
  clientName: string;
  staffName?: string | null;
  serviceNames: string[];
  startsAt: string;
  endsAt: string;
  status: string;
  totalCents?: number | null;
  currency?: string;
  href?: string;
};

export function AppointmentDrawer({
  open,
  onOpenChange,
  appointment,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: AppointmentDrawerData | null;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Appointment</SheetTitle>
        </SheetHeader>
        {appointment ? (
          <div className="mt-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{appointment.clientName}</p>
                <p className="text-sm text-muted-foreground">
                  {appointment.serviceNames.join(", ") || "Service"}
                </p>
              </div>
              <Badge variant="secondary" className="capitalize">
                {appointment.status.replaceAll("_", " ")}
              </Badge>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">When</dt>
                <dd className="text-right font-medium">
                  {format(new Date(appointment.startsAt), "MMM d · h:mm a")}
                </dd>
              </div>
              {appointment.staffName ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Staff</dt>
                  <dd className="font-medium">{appointment.staffName}</dd>
                </div>
              ) : null}
              {appointment.totalCents != null ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Total</dt>
                  <dd className="font-medium">
                    {formatMoney(
                      appointment.totalCents,
                      appointment.currency ?? "usd",
                    )}
                  </dd>
                </div>
              ) : null}
            </dl>
            {appointment.href ? (
              <Button asChild className="min-h-11 w-full bg-blue-600">
                <Link href={appointment.href}>Open details</Link>
              </Button>
            ) : null}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
