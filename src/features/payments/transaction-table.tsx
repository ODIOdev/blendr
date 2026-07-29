"use client";

import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatMoney } from "@/lib/money";
import { RefundConfirmationDialog } from "@/features/payments/refund-dialog";

export type TransactionRow = {
  id: string;
  payment_intent_id: string | null;
  amount_cents: number;
  application_fee_cents: number;
  net_cents: number;
  currency: string;
  status: string;
  processed_at: string | null;
  created_at: string;
  stripe_charge_id: string | null;
};

export function TransactionHistoryTable({
  studioId,
  rows,
}: {
  studioId: string;
  rows: TransactionRow[];
}) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-black/10 px-4 py-10 text-center text-sm text-[var(--blendr-deep)]/55">
        No transactions yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-black/5 bg-white">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Amount</TableHead>
            <TableHead>Fee</TableHead>
            <TableHead>Net</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="whitespace-nowrap text-sm">
                {format(
                  new Date(row.processed_at ?? row.created_at),
                  "MMM d, yyyy",
                )}
              </TableCell>
              <TableCell>
                {formatMoney(row.amount_cents, row.currency)}
              </TableCell>
              <TableCell>
                {formatMoney(row.application_fee_cents, row.currency)}
              </TableCell>
              <TableCell>{formatMoney(row.net_cents, row.currency)}</TableCell>
              <TableCell>
                <Badge variant="secondary">
                  {row.status.replaceAll("_", " ")}
                </Badge>
              </TableCell>
              <TableCell>
                {row.payment_intent_id &&
                ["succeeded", "partially_refunded"].includes(row.status) ? (
                  <RefundConfirmationDialog
                    studioId={studioId}
                    paymentIntentId={row.payment_intent_id}
                    maxAmountCents={row.amount_cents}
                    currency={row.currency}
                  />
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
