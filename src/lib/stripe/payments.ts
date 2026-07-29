import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { ensureStripeCustomer } from "@/lib/stripe/customers";
import { getPlatformFeeBps, applicationFeeAmount } from "@/lib/stripe/fees";
import {
  calculateServerPricing,
  type ServerPricingInput,
} from "@/lib/stripe/pricing";
import {
  logPaymentError,
  withRequestIdempotency,
} from "@/lib/stripe/idempotency";
import type { Json } from "@/types/database";

async function requireConnect(studioId: string) {
  const admin = createAdminClient();
  const { data: connect } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", studioId)
    .maybeSingle();

  if (!connect?.charges_enabled) {
    throw new Error(
      "This studio has not completed Stripe Connect onboarding yet.",
    );
  }
  return connect;
}

export async function createConnectDestinationPaymentIntent(params: {
  studioId: string;
  appointmentId?: string | null;
  amountCents: number;
  currency: string;
  kind: string;
  customerEmail?: string | null;
  customerName?: string | null;
  profileId?: string | null;
  clientProfileId?: string | null;
  applicationFeeCents?: number;
  metadata?: Record<string, string>;
  idempotencyKey: string;
  setupFutureUsage?: boolean;
}) {
  return withRequestIdempotency({
    key: params.idempotencyKey,
    scope: "payment_intent",
    payload: {
      studioId: params.studioId,
      appointmentId: params.appointmentId,
      amountCents: params.amountCents,
      kind: params.kind,
    },
    run: async () => {
      const admin = createAdminClient();
      const stripe = getStripe();
      const connect = await requireConnect(params.studioId);
      const fees = await getPlatformFeeBps();

      const feeCents =
        params.applicationFeeCents ??
        applicationFeeAmount(
          params.amountCents,
          params.kind === "tip"
            ? fees.tip_application_fee_bps
            : fees.application_fee_bps,
        );

      let paymentCustomerId: string | null = null;
      let stripeCustomerId: string | undefined;

      if (params.customerEmail) {
        const customer = await ensureStripeCustomer({
          email: params.customerEmail,
          profileId: params.profileId,
          clientProfileId: params.clientProfileId,
          name: params.customerName,
        });
        paymentCustomerId = customer.id;
        stripeCustomerId = customer.stripe_customer_id;
      }

      const { data: payment, error } = await admin
        .from("payment_intents")
        .insert({
          studio_id: params.studioId,
          appointment_id: params.appointmentId ?? null,
          payment_customer_id: paymentCustomerId,
          connected_account_id: connect.id,
          amount_cents: params.amountCents,
          application_fee_cents: feeCents,
          currency: params.currency,
          status: "pending",
          kind: params.kind,
          metadata: (params.metadata ?? {}) as Json,
          created_by: params.profileId ?? null,
        })
        .select("*")
        .single();

      if (error || !payment) {
        throw new Error(error?.message ?? "Failed to create payment record");
      }

      try {
        const intent = await stripe.paymentIntents.create(
          {
            amount: params.amountCents,
            currency: params.currency,
            customer: stripeCustomerId,
            application_fee_amount: feeCents,
            transfer_data: {
              destination: connect.stripe_account_id,
            },
            automatic_payment_methods: { enabled: true },
            setup_future_usage: params.setupFutureUsage
              ? "off_session"
              : undefined,
            metadata: {
              payment_id: payment.id,
              studio_id: params.studioId,
              appointment_id: params.appointmentId ?? "",
              kind: params.kind,
              ...(params.metadata ?? {}),
            },
          },
          { idempotencyKey: `pi_${params.idempotencyKey}` },
        );

        await admin
          .from("payment_intents")
          .update({
            stripe_payment_intent_id: intent.id,
            status:
              intent.status === "requires_action"
                ? "requires_action"
                : "processing",
          })
          .eq("id", payment.id);

        return {
          paymentId: payment.id,
          clientSecret: intent.client_secret,
          paymentIntentId: intent.id,
          amountCents: params.amountCents,
          applicationFeeCents: feeCents,
          currency: params.currency,
        };
      } catch (err) {
        logPaymentError("createPaymentIntent", err, {
          payment_id: payment.id,
          studio_id: params.studioId,
        });
        await admin
          .from("payment_intents")
          .update({ status: "failed" })
          .eq("id", payment.id);
        throw err;
      }
    },
  });
}

export async function createSetupIntentForCustomer(params: {
  email: string;
  profileId?: string | null;
  clientProfileId?: string | null;
  name?: string | null;
  idempotencyKey: string;
}) {
  return withRequestIdempotency({
    key: params.idempotencyKey,
    scope: "setup_intent",
    payload: { email: params.email, profileId: params.profileId },
    run: async () => {
      const stripe = getStripe();
      const customer = await ensureStripeCustomer(params);
      const intent = await stripe.setupIntents.create(
        {
          customer: customer.stripe_customer_id,
          payment_method_types: ["card"],
          metadata: {
            payment_customer_id: customer.id,
            profile_id: params.profileId ?? "",
          },
        },
        { idempotencyKey: `si_${params.idempotencyKey}` },
      );

      return {
        setupIntentId: intent.id,
        clientSecret: intent.client_secret,
        customerId: customer.id,
        stripeCustomerId: customer.stripe_customer_id,
      };
    },
  });
}

export async function createAppointmentPaymentIntent(params: {
  studioId: string;
  appointmentId: string;
  pricing: ServerPricingInput & { kind?: "booking" | "deposit" | "balance" };
  customerEmail: string;
  customerName?: string;
  profileId?: string | null;
  clientProfileId?: string | null;
  idempotencyKey: string;
}) {
  const pricing = await calculateServerPricing(params.pricing);
  if (pricing.chargeCents <= 0) {
    return {
      paymentId: null,
      clientSecret: null,
      amountCents: 0,
      pricing,
      free: true,
    };
  }

  const kind =
    params.pricing.kind ??
    (params.pricing.collectBalance
      ? "balance"
      : pricing.depositCents > 0 && (params.pricing.amountPaidCents ?? 0) === 0
        ? "deposit"
        : "booking");

  const result = await createConnectDestinationPaymentIntent({
    studioId: params.studioId,
    appointmentId: params.appointmentId,
    amountCents: pricing.chargeCents,
    currency: pricing.currency,
    kind,
    customerEmail: params.customerEmail,
    customerName: params.customerName,
    profileId: params.profileId,
    clientProfileId: params.clientProfileId,
    applicationFeeCents: pricing.applicationFeeCents,
    idempotencyKey: params.idempotencyKey,
    metadata: {
      discount_code_id: pricing.discountCodeId ?? "",
      gift_card_id: pricing.giftCardId ?? "",
      gift_card_cents: String(pricing.giftCardCents),
    },
  });

  return { ...result, pricing, free: false };
}

export async function createTipPayment(params: {
  studioId: string;
  appointmentId: string;
  amountCents: number;
  currency: string;
  customerEmail?: string | null;
  profileId?: string | null;
  staffProfileId?: string | null;
  idempotencyKey: string;
}) {
  const admin = createAdminClient();
  const { data: settings } = await admin
    .from("studio_settings")
    .select("tips_to")
    .eq("studio_id", params.studioId)
    .maybeSingle();

  const fees = await getPlatformFeeBps();
  const feeCents = applicationFeeAmount(
    params.amountCents,
    fees.tip_application_fee_bps,
  );

  const { data: tip, error } = await admin
    .from("tips")
    .insert({
      studio_id: params.studioId,
      appointment_id: params.appointmentId,
      staff_profile_id:
        settings?.tips_to === "staff" ? params.staffProfileId ?? null : null,
      amount_cents: params.amountCents,
      application_fee_cents: feeCents,
      currency: params.currency,
      status: "pending",
      created_by: params.profileId ?? null,
    })
    .select("*")
    .single();

  if (error || !tip) {
    throw new Error(error?.message ?? "Failed to create tip");
  }

  const intent = await createConnectDestinationPaymentIntent({
    studioId: params.studioId,
    appointmentId: params.appointmentId,
    amountCents: params.amountCents,
    currency: params.currency,
    kind: "tip",
    customerEmail: params.customerEmail,
    profileId: params.profileId,
    applicationFeeCents: feeCents,
    idempotencyKey: params.idempotencyKey,
    metadata: {
      tip_id: tip.id,
      tips_to: settings?.tips_to ?? "studio",
    },
  });

  await admin
    .from("tips")
    .update({
      payment_intent_id: String(intent.paymentId),
      status: "processing",
    })
    .eq("id", tip.id);

  return { tip, ...intent };
}

export async function createRefund(params: {
  paymentIntentRowId?: string;
  stripePaymentIntentId?: string;
  amountCents?: number | null;
  reason?: string;
  idempotencyKey: string;
  createdBy?: string | null;
}) {
  return withRequestIdempotency({
    key: params.idempotencyKey,
    scope: "refund",
    payload: {
      paymentIntentRowId: params.paymentIntentRowId,
      stripePaymentIntentId: params.stripePaymentIntentId,
      amountCents: params.amountCents,
    },
    run: async () => {
      const admin = createAdminClient();
      const stripe = getStripe();

      const { data: payment } = params.paymentIntentRowId
        ? await admin
            .from("payment_intents")
            .select("*")
            .eq("id", params.paymentIntentRowId)
            .single()
        : await admin
            .from("payment_intents")
            .select("*")
            .eq(
              "stripe_payment_intent_id",
              params.stripePaymentIntentId ?? "",
            )
            .single();

      if (!payment?.stripe_payment_intent_id) {
        throw new Error("Payment not found");
      }

      const refundAmount =
        params.amountCents == null
          ? undefined
          : Math.min(params.amountCents, payment.amount_cents);

      try {
        const refund = await stripe.refunds.create(
          {
            payment_intent: payment.stripe_payment_intent_id,
            amount: refundAmount,
            reason: "requested_by_customer",
            metadata: {
              payment_id: payment.id,
              studio_id: payment.studio_id,
              note: params.reason ?? "",
            },
          },
          { idempotencyKey: `re_${params.idempotencyKey}` },
        );

        const { data: row } = await admin
          .from("refunds")
          .insert({
            studio_id: payment.studio_id,
            payment_intent_id: payment.id,
            stripe_refund_id: refund.id,
            amount_cents: refund.amount,
            currency: refund.currency,
            status:
              refund.status === "succeeded"
                ? "succeeded"
                : refund.status === "failed"
                  ? "failed"
                  : "processing",
            reason: params.reason ?? null,
            created_by: params.createdBy ?? null,
          })
          .select("*")
          .single();

        const full =
          refund.amount >= payment.amount_cents || params.amountCents == null;
        await admin
          .from("payment_intents")
          .update({
            status: full ? "refunded" : "partially_refunded",
          })
          .eq("id", payment.id);

        return {
          refundId: row?.id ?? null,
          stripeRefundId: refund.id,
          amountCents: refund.amount,
          status: refund.status,
        };
      } catch (err) {
        logPaymentError("createRefund", err, { payment_id: payment.id });
        throw err;
      }
    },
  });
}

export async function createFeeCharge(params: {
  studioId: string;
  appointmentId: string;
  amountCents: number;
  currency: string;
  kind: "cancellation_fee" | "no_show_fee";
  customerEmail: string;
  profileId?: string | null;
  clientProfileId?: string | null;
  idempotencyKey: string;
}) {
  return createConnectDestinationPaymentIntent({
    ...params,
    metadata: { fee_kind: params.kind },
  });
}

export async function createSubscriptionCheckout(params: {
  studioId: string;
  planCode: string;
  customerEmail: string;
  profileId: string;
  idempotencyKey: string;
}) {
  return withRequestIdempotency({
    key: params.idempotencyKey,
    scope: "subscription_checkout",
    payload: params,
    run: async () => {
      const admin = createAdminClient();
      const stripe = getStripe();
      const env = getServerEnv();

      const { data: plan } = await admin
        .from("subscription_plans")
        .select("*")
        .eq("code", params.planCode)
        .maybeSingle();

      if (!plan) throw new Error("Plan not found");

      const customer = await ensureStripeCustomer({
        email: params.customerEmail,
        profileId: params.profileId,
      });

      // Prefer Stripe Price ID on plan when present
      let lineItems: Stripe.Checkout.SessionCreateParams.LineItem[];

      if (plan.stripe_price_id) {
        lineItems = [{ price: plan.stripe_price_id, quantity: 1 }];
      } else {
        lineItems = [
          {
            quantity: 1,
            price_data: {
              currency: plan.currency || "usd",
              unit_amount: plan.price_cents,
              recurring: {
                interval: plan.interval === "year" ? "year" : "month",
              },
              product_data: { name: `Blendr ${plan.name}` },
            },
          },
        ];
      }

      const session = await stripe.checkout.sessions.create(
        {
          mode: "subscription",
          customer: customer.stripe_customer_id,
          line_items: lineItems,
          success_url: `${env.NEXT_PUBLIC_APP_URL}/business/settings?billing=success`,
          cancel_url: `${env.NEXT_PUBLIC_APP_URL}/business/settings?billing=canceled`,
          metadata: {
            studio_id: params.studioId,
            plan_id: plan.id,
            kind: "subscription",
          },
          subscription_data: {
            metadata: {
              studio_id: params.studioId,
              plan_id: plan.id,
            },
            trial_period_days: 14,
          },
        },
        { idempotencyKey: `sub_${params.idempotencyKey}` },
      );

      return {
        checkoutUrl: session.url,
        sessionId: session.id,
      };
    },
  });
}

export async function createBillingPortalSession(params: {
  profileId: string;
  email: string;
}) {
  const stripe = getStripe();
  const env = getServerEnv();
  const customer = await ensureStripeCustomer({
    email: params.email,
    profileId: params.profileId,
  });

  const session = await stripe.billingPortal.sessions.create({
    customer: customer.stripe_customer_id,
    return_url: `${env.NEXT_PUBLIC_APP_URL}/business/settings`,
  });

  return { url: session.url };
}

// Re-export booking checkout for compatibility
export { createBookingCheckoutSession, createTipCheckoutSession } from "@/lib/stripe/checkout";
