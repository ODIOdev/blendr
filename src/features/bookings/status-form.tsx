"use client";

import { useTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateAppointmentStatus } from "@/features/bookings/actions";
import { toast } from "sonner";
import type { AppointmentStatus } from "@/types/domain";

const statuses: AppointmentStatus[] = [
  "pending",
  "awaiting_deposit",
  "confirmed",
  "checked_in",
  "in_progress",
  "completed",
  "cancelled_by_client",
  "cancelled_by_business",
  "no_show",
  "refunded",
];

export function AppointmentStatusForm({
  appointmentId,
  studioId,
  status,
}: {
  appointmentId: string;
  studioId: string;
  status: AppointmentStatus;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Select
      disabled={pending}
      defaultValue={status}
      onValueChange={(value) => {
        startTransition(async () => {
          const result = await updateAppointmentStatus({
            appointment_id: appointmentId,
            studio_id: studioId,
            status: value,
          });
          if (result.error) {
            toast.error(result.error);
            return;
          }
          toast.success("Status updated");
        });
      }}
    >
      <SelectTrigger className="w-[200px]" aria-label="Appointment status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {statuses.map((s) => (
          <SelectItem key={s} value={s}>
            {s.replaceAll("_", " ")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
