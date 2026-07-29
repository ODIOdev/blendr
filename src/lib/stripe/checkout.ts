import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { applicationFeeAmount } from "@/lib/money";
import { getPlatformFeeBps } from "@/lib/stripe/fees";

export { getPlatformFeeBps };

type CheckoutParams = {
  studioId: string;
  appointmentId: string;
  clientId: string;
  amountCents: number;
  currency: string;
  productName: string;
  customerEmail: string;
  successPath: string;
  cancelPath: string;
};

export async function createBookingCheckoutSession(params: CheckoutParams) {
  const admin = createAdminClient();
  const stripe = getStripe();
  const env = getServerEnv();
  const fees = await getPlatformFeeBps();

  const { data: connect } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", params.studioId)
    .maybeSingle();

  if (!connect?.charges_enabled) {
    throw new Error(
      "This studio has not completed Stripe Connect onboarding yet.",
    );
  }

  const feeCents = applicationFeeAmount(
    params.amountCents,
    fees.application_fee_bps,
  );

  const { data: payment, error: paymentError } = await admin
    .from("payment_intents")
    .insert({
      studio_id: params.studioId,
      appointment_id: params.appointmentId,
      connected_account_id: connect.id,
      amount_cents: params.amountCents,
      application_fee_cents: feeCents,
      currency: params.currency,
      status: "pending",
      kind: "booking",
      metadata: {
        kind: "booking",
        application_fee_bps: fees.application_fee_bps,
        client_id: params.clientId,
      },
    })
    .select("*")
    .single();

  if (paymentError || !payment) {
    throw new Error(paymentError?.message ?? "Failed to create payment record");
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: params.customerEmail,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: params.currency,
          unit_amount: params.amountCents,
          product_data: {
            name: params.productName,
          },
        },
      },
    ],
    payment_intent_data: {
      application_fee_amount: feeCents,
      transfer_data: {
        destination: connect.stripe_account_id,
      },
      metadata: {
        payment_id: payment.id,
        appointment_id: params.appointmentId,
        studio_id: params.studioId,
        kind: "booking",
      },
    },
    success_url: `${env.NEXT_PUBLIC_APP_URL}${params.successPath}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.NEXT_PUBLIC_APP_URL}${params.cancelPath}`,
    metadata: {
      payment_id: payment.id,
      appointment_id: params.appointmentId,
      studio_id: params.studioId,
      kind: "booking",
    },
  });

  await admin
    .from("payment_intents")
    .update({
      stripe_checkout_session_id: session.id,
      status: "processing",
    })
    .eq("id", payment.id);

  if (!session.url) {
    throw new Error("Stripe Checkout session missing URL");
  }

  return { session, payment };
}

export async function createTipCheckoutSession(params: {
  studioId: string;
  appointmentId: string;
  amountCents: number;
  currency: string;
  customerEmail?: string | null;
}) {
  const admin = createAdminClient();
  const stripe = getStripe();
  const env = getServerEnv();
  const fees = await getPlatformFeeBps();

  const { data: connect } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", params.studioId)
    .maybeSingle();

  if (!connect?.charges_enabled) {
    throw new Error("Studio Connect account is not enabled for charges");
  }

  const feeCents = applicationFeeAmount(
    params.amountCents,
    fees.tip_application_fee_bps,
  );

  const { data: tip, error } = await admin
    .from("tips")
    .insert({
      studio_id: params.studioId,
      appointment_id: params.appointmentId,
      amount_cents: params.amountCents,
      application_fee_cents: feeCents,
      currency: params.currency,
      status: "pending",
    })
    .select("*")
    .single();

  if (error || !tip) {
    throw new Error(error?.message ?? "Failed to create tip record");
  }

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: params.customerEmail || undefined,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: params.currency,
          unit_amount: params.amountCents,
          product_data: { name: "Tip" },
        },
      },
    ],
    payment_intent_data: {
      application_fee_amount: feeCents,
      transfer_data: {
        destination: connect.stripe_account_id,
      },
      metadata: {
        tip_id: tip.id,
        appointment_id: params.appointmentId,
        studio_id: params.studioId,
        kind: "tip",
      },
    },
    success_url: `${env.NEXT_PUBLIC_APP_URL}/client?tip=success`,
    cancel_url: `${env.NEXT_PUBLIC_APP_URL}/client?tip=canceled`,
    metadata: {
      tip_id: tip.id,
      appointment_id: params.appointmentId,
      studio_id: params.studioId,
      kind: "tip",
    },
  });

  await admin
    .from("tips")
    .update({
      status: "processing",
    })
    .eq("id", tip.id);

  if (!session.url) {
    throw new Error("Stripe Checkout session missing URL");
  }

  return { session, tip };
}

export async function createTipPaymentIntent(params: {
  studioId: string;
  appointmentId: string;
  amountCents: number;
  currency: string;
}) {
  const admin = createAdminClient();
  const stripe = getStripe();
  const fees = await getPlatformFeeBps();

  const { data: connect } = await admin
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", params.studioId)
    .maybeSingle();

  if (!connect?.charges_enabled) {
    throw new Error("Studio Connect account is not enabled for charges");
  }

  const feeCents = applicationFeeAmount(
    params.amountCents,
    fees.tip_application_fee_bps,
  );

  const { data: tip, error } = await admin
    .from("tips")
    .insert({
      studio_id: params.studioId,
      appointment_id: params.appointmentId,
      amount_cents: params.amountCents,
      application_fee_cents: feeCents,
      currency: params.currency,
      status: "pending",
    })
    .select("*")
    .single();

  if (error || !tip) {
    throw new Error(error?.message ?? "Failed to create tip record");
  }

  const intent = await stripe.paymentIntents.create({
    amount: params.amountCents,
    currency: params.currency,
    application_fee_amount: feeCents,
    transfer_data: {
      destination: connect.stripe_account_id,
    },
    metadata: {
      tip_id: tip.id,
      appointment_id: params.appointmentId,
      studio_id: params.studioId,
      kind: "tip",
    },
    automatic_payment_methods: { enabled: true },
  });

  await admin
    .from("tips")
    .update({
      status: "processing",
    })
    .eq("id", tip.id);

  return { intent, tip };
}
