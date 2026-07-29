"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePlatformFees } from "@/features/payments/actions";
import { toast } from "sonner";

export function PlatformFeeForm({
  applicationFeeBps,
  tipApplicationFeeBps,
}: {
  applicationFeeBps: number;
  tipApplicationFeeBps: number;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setError(null);
        startTransition(async () => {
          const result = await updatePlatformFees({
            application_fee_bps: Number(fd.get("application_fee_bps")),
            tip_application_fee_bps: Number(fd.get("tip_application_fee_bps")),
          });
          if (result.error) {
            setError(result.error);
            return;
          }
          toast.success("Platform fees updated");
        });
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="application_fee_bps">Booking fee (bps)</Label>
        <Input
          id="application_fee_bps"
          name="application_fee_bps"
          type="number"
          min={0}
          max={10000}
          defaultValue={applicationFeeBps}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="tip_application_fee_bps">Tip fee (bps)</Label>
        <Input
          id="tip_application_fee_bps"
          name="tip_application_fee_bps"
          type="number"
          min={0}
          max={10000}
          defaultValue={tipApplicationFeeBps}
          required
        />
      </div>
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        disabled={pending}
        className="bg-[var(--blendr-royal)]"
      >
        {pending ? "Saving…" : "Save fees"}
      </Button>
    </form>
  );
}
