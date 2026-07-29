export function formatMoney(
  cents: number,
  currency = "usd",
  locale = "en-US",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

export function applicationFeeAmount(
  amountCents: number,
  feeBps: number,
): number {
  return Math.round((amountCents * feeBps) / 10_000);
}

export function bpsToPercent(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

/** Deposit due now from configured bps, never exceeding chargeable total. */
export function calculateDepositCents(params: {
  totalCents: number;
  depositBps: number;
  depositRequired?: boolean;
}): number {
  if (!params.depositRequired && params.depositBps <= 0) return 0;
  const deposit = Math.round((params.totalCents * params.depositBps) / 10_000);
  return Math.min(params.totalCents, Math.max(0, deposit));
}

/** Cancellation fee from bps when inside the cancellation window. */
export function calculateCancellationFeeCents(params: {
  totalCents: number;
  feeBps: number;
  hoursUntilStart: number;
  windowHours: number;
}): number {
  if (params.hoursUntilStart >= params.windowHours) return 0;
  return Math.round((params.totalCents * params.feeBps) / 10_000);
}

export function remainingBalanceCents(params: {
  totalCents: number;
  amountPaidCents: number;
}): number {
  return Math.max(0, params.totalCents - params.amountPaidCents);
}
