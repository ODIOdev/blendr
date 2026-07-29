"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  cancelAppointment,
  checkInAppointment,
  completeAppointment,
  markNoShow,
  previewCancellation,
  rescheduleAppointment,
  startAppointment,
  confirmAppointment,
} from "@/features/bookings/actions";
import { toast } from "sonner";
import { formatMoney } from "@/lib/money";

export function AppointmentActions({
  appointmentId,
  studioId,
  status,
}: {
  appointmentId: string;
  studioId: string;
  status: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<{
    feeCents: number;
    refundCents: number;
  } | null>(null);
  const [rescheduleAt, setRescheduleAt] = useState("");

  function run(
    label: string,
    fn: () => Promise<{ error?: string } | { data?: unknown; success?: boolean }>,
  ) {
    startTransition(async () => {
      const result = await fn();
      if (result && "error" in result && result.error) {
        toast.error(result.error);
        return;
      }
      toast.success(label);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {["pending", "awaiting_deposit"].includes(status) ? (
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              run("Confirmed", () =>
                confirmAppointment({ appointment_id: appointmentId }),
              )
            }
          >
            Confirm
          </Button>
        ) : null}
        {["confirmed", "awaiting_deposit"].includes(status) ? (
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() =>
              run("Checked in", () =>
                checkInAppointment({ appointment_id: appointmentId }),
              )
            }
          >
            Check in
          </Button>
        ) : null}
        {["checked_in", "confirmed"].includes(status) ? (
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() =>
              run("Started", () =>
                startAppointment({ appointment_id: appointmentId }),
              )
            }
          >
            Start
          </Button>
        ) : null}
        {["in_progress", "checked_in", "confirmed"].includes(status) ? (
          <Button
            size="sm"
            disabled={pending}
            className="bg-[var(--blendr-royal)]"
            onClick={() =>
              run("Completed", () =>
                completeAppointment({ appointment_id: appointmentId }),
              )
            }
          >
            Complete
          </Button>
        ) : null}
        {!status.startsWith("cancelled") && status !== "completed" && status !== "no_show" ? (
          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() =>
              run("Marked no-show", () =>
                markNoShow({ appointment_id: appointmentId }),
              )
            }
          >
            No-show
          </Button>
        ) : null}
      </div>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogTrigger asChild>
          <Button
            size="sm"
            variant="destructive"
            disabled={pending || status.startsWith("cancelled")}
            onClick={() => {
              previewCancellation({ appointment_id: appointmentId }).then(
                (result) => {
                  if (result.data) {
                    setPreview({
                      feeCents: result.data.feeCents,
                      refundCents: result.data.refundCents,
                    });
                  }
                },
              );
            }}
          >
            Cancel
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel appointment</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {preview ? (
              <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                Fee: {formatMoney(preview.feeCents)} · Refund:{" "}
                {formatMoney(preview.refundCents)}
              </div>
            ) : null}
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>
            <Button
              disabled={pending || !reason.trim()}
              variant="destructive"
              className="w-full"
              onClick={() =>
                run("Cancelled", async () => {
                  const result = await cancelAppointment({
                    appointment_id: appointmentId,
                    reason,
                    actor: "business",
                  });
                  if (!("error" in result && result.error)) setCancelOpen(false);
                  return result;
                })
              }
            >
              Confirm cancellation
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="rounded-xl border border-black/10 p-3 space-y-2">
        <Label>Reschedule (UTC ISO or local datetime)</Label>
        <Input
          type="datetime-local"
          value={rescheduleAt}
          onChange={(e) => setRescheduleAt(e.target.value)}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={pending || !rescheduleAt}
          onClick={() => {
            const iso = new Date(rescheduleAt).toISOString();
            run("Rescheduled", () =>
              rescheduleAppointment({
                appointment_id: appointmentId,
                starts_at: iso,
              }),
            );
          }}
        >
          Reschedule
        </Button>
      </div>

      <p className="sr-only">{studioId}</p>
    </div>
  );
}
