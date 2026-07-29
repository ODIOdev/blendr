import { describe, expect, it } from "vitest";
import {
  applicationFeeAmount,
  calculateCancellationFeeCents,
  calculateDepositCents,
  remainingBalanceCents,
} from "@/lib/money";

describe("money helpers", () => {
  it("calculates application fees in cents from bps", () => {
    expect(applicationFeeAmount(10_000, 250)).toBe(250);
    expect(applicationFeeAmount(999, 250)).toBe(25);
  });

  it("calculates deposits without exceeding total", () => {
    expect(
      calculateDepositCents({
        totalCents: 10_000,
        depositBps: 5000,
        depositRequired: true,
      }),
    ).toBe(5_000);
    expect(
      calculateDepositCents({
        totalCents: 100,
        depositBps: 10_000,
        depositRequired: true,
      }),
    ).toBe(100);
  });

  it("skips cancellation fee outside the window", () => {
    expect(
      calculateCancellationFeeCents({
        totalCents: 10_000,
        feeBps: 5000,
        hoursUntilStart: 48,
        windowHours: 24,
      }),
    ).toBe(0);
    expect(
      calculateCancellationFeeCents({
        totalCents: 10_000,
        feeBps: 5000,
        hoursUntilStart: 12,
        windowHours: 24,
      }),
    ).toBe(5_000);
  });

  it("computes remaining balance", () => {
    expect(
      remainingBalanceCents({ totalCents: 10_000, amountPaidCents: 2_500 }),
    ).toBe(7_500);
    expect(
      remainingBalanceCents({ totalCents: 1_000, amountPaidCents: 1_500 }),
    ).toBe(0);
  });
});
