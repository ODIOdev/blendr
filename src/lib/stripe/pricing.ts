import { createAdminClient } from "@/lib/supabase/admin";
import { applicationFeeAmount, getPlatformFeeBps } from "@/lib/stripe/fees";

export type PricingLine = {
  serviceId?: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  durationMinutes?: number;
};

export type ServerPricingInput = {
  studioId: string;
  lines: PricingLine[];
  addonCents?: number;
  discountCode?: string | null;
  giftCardCode?: string | null;
  tipCents?: number;
  depositCents?: number | null;
  collectBalance?: boolean;
  amountPaidCents?: number;
};

export type ServerPricingResult = {
  subtotalCents: number;
  discountCents: number;
  giftCardCents: number;
  tipCents: number;
  taxCents: number;
  totalCents: number;
  depositCents: number;
  balanceDueCents: number;
  chargeCents: number;
  applicationFeeCents: number;
  applicationFeeBps: number;
  currency: string;
  discountCodeId: string | null;
  giftCardId: string | null;
};

/**
 * Recalculate trusted totals server-side. Never trust browser amounts.
 */
export async function calculateServerPricing(
  input: ServerPricingInput,
): Promise<ServerPricingResult> {
  const admin = createAdminClient();

  const { data: studio } = await admin
    .from("studios")
    .select("id, currency, deposit_required, deposit_bps")
    .eq("id", input.studioId)
    .single();

  if (!studio) throw new Error("Studio not found");

  const subtotalCents =
    input.lines.reduce(
      (sum, line) => sum + line.unitPriceCents * line.quantity,
      0,
    ) + (input.addonCents ?? 0);

  let discountCents = 0;
  let discountCodeId: string | null = null;

  if (input.discountCode?.trim()) {
    const code = input.discountCode.trim().toUpperCase();
    const { data: discount } = await admin
      .from("discount_codes")
      .select("*")
      .eq("studio_id", input.studioId)
      .eq("code", code)
      .eq("is_active", true)
      .maybeSingle();

    if (discount) {
      const now = new Date();
      const startsOk =
        !discount.starts_at || new Date(discount.starts_at) <= now;
      const endsOk = !discount.ends_at || new Date(discount.ends_at) >= now;
      const underMax =
        discount.max_redemptions == null ||
        discount.redemption_count < discount.max_redemptions;

      if (startsOk && endsOk && underMax) {
        discountCodeId = discount.id;
        if (discount.percent_off_bps != null) {
          discountCents = Math.round(
            (subtotalCents * discount.percent_off_bps) / 10_000,
          );
        } else if (discount.amount_off_cents != null) {
          discountCents = Math.min(subtotalCents, discount.amount_off_cents);
        }
      }
    }
  }

  const afterDiscount = Math.max(0, subtotalCents - discountCents);
  const tipCents = Math.max(0, input.tipCents ?? 0);
  const taxCents = 0;
  let giftCardCents = 0;
  let giftCardId: string | null = null;

  if (input.giftCardCode?.trim()) {
    const { data: card } = await admin
      .from("gift_cards")
      .select("*")
      .eq("studio_id", input.studioId)
      .eq("code", input.giftCardCode.trim().toUpperCase())
      .eq("is_active", true)
      .maybeSingle();

    if (card && card.balance_cents > 0) {
      giftCardId = card.id;
      const payable = afterDiscount + tipCents + taxCents;
      giftCardCents = Math.min(card.balance_cents, payable);
    }
  }

  const totalCents = Math.max(
    0,
    afterDiscount + tipCents + taxCents - giftCardCents,
  );

  let depositCents = 0;
  if (input.depositCents != null) {
    depositCents = Math.min(totalCents, Math.max(0, input.depositCents));
  } else if (studio.deposit_required) {
    depositCents = Math.round((afterDiscount * studio.deposit_bps) / 10_000);
  }

  const amountPaid = Math.max(0, input.amountPaidCents ?? 0);
  const balanceDueCents = Math.max(0, totalCents - amountPaid);

  let chargeCents = totalCents;
  if (input.collectBalance) {
    chargeCents = balanceDueCents;
  } else if (depositCents > 0 && amountPaid === 0) {
    chargeCents = Math.min(depositCents, totalCents);
  }

  const fees = await getPlatformFeeBps();
  const tipPortion = Math.min(tipCents, chargeCents);
  const bookingPortion = Math.max(0, chargeCents - tipPortion);
  const applicationFeeCents =
    applicationFeeAmount(bookingPortion, fees.application_fee_bps) +
    applicationFeeAmount(tipPortion, fees.tip_application_fee_bps);

  return {
    subtotalCents,
    discountCents,
    giftCardCents,
    tipCents,
    taxCents,
    totalCents,
    depositCents,
    balanceDueCents,
    chargeCents,
    applicationFeeCents,
    applicationFeeBps: fees.application_fee_bps,
    currency: studio.currency,
    discountCodeId,
    giftCardId,
  };
}

export async function calculateCancellationFeeCents(params: {
  studioId: string;
  totalCents: number;
  startsAt: string;
}): Promise<number> {
  const admin = createAdminClient();
  const { data: studio } = await admin
    .from("studios")
    .select("cancellation_fee_bps, cancellation_window_hours")
    .eq("id", params.studioId)
    .single();

  if (!studio) return 0;

  const hoursUntil =
    (new Date(params.startsAt).getTime() - Date.now()) / (1000 * 60 * 60);
  if (hoursUntil >= studio.cancellation_window_hours) return 0;

  return Math.round(
    (params.totalCents * studio.cancellation_fee_bps) / 10_000,
  );
}

export async function calculateNoShowFeeCents(params: {
  studioId: string;
  totalCents: number;
}): Promise<number> {
  const admin = createAdminClient();
  const { data: studio } = await admin
    .from("studios")
    .select("cancellation_fee_bps")
    .eq("id", params.studioId)
    .single();

  const bps = studio?.cancellation_fee_bps ?? 0;
  return Math.round((params.totalCents * bps) / 10_000);
}
