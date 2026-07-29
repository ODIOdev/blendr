"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function TipButton({
  appointmentId,
  baseAmountCents,
}: {
  appointmentId: string;
  baseAmountCents?: number;
}) {
  return (
    <Button variant="outline" asChild>
      <Link
        href={`/payments/tip/${appointmentId}${
          baseAmountCents != null ? `?base=${baseAmountCents}` : ""
        }`}
      >
        Leave a tip
      </Link>
    </Button>
  );
}
