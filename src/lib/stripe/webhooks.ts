import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/client";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/env";
import { syncConnectAccount } from "@/lib/stripe/connect";
import { claimWebhookEvent, logPaymentError } from "@/lib/stripe/idempotency";
import type { Enums, Json } from "@/types/database";

function paymentStatusFromIntent(
  status: Stripe.PaymentIntent.Status,
): Enums<"payment_status"> {
  switch (status) {
    case "succeeded":
      return "succeeded";
    case "processing":
      return "processing";
    case "canceled":
      return "cancelled";
    case "requires_payment_method":
    case "requires_confirmation":
    case "requires_action":
    case "requires_capture":
      return "requires_action";
    default:
      return "failed";
  }
}

async function upsertTransactionFromIntent(intent: Stripe.PaymentIntent) {
  const admin = createAdminClient();
  const paymentId = intent.metadata.payment_id;
  const studioId = intent.metadata.studio_id;
  if (!paymentId || !studioId) return;

  const chargeId =
    typeof intent.latest_charge === "string"
      ? intent.latest_charge
      : intent.latest_charge?.id;

  const amount = intent.amount_received || intent.amount;
  const fee = Number(intent.application_fee_amount ?? 0);

  await admin.from("transactions").upsert(
    {
      studio_id: studioId,
      payment_intent_id: paymentId,
      appointment_id: intent.metadata.appointment_id || null,
      stripe_charge_id: chargeId ?? `pi_${intent.id}`,
      amount_cents: amount,
      application_fee_cents: fee,
      net_cents: amount - fee,
      currency: intent.currency,
      status: paymentStatusFromIntent(intent.status),
      processed_at: new Date().toISOString(),
    },
    { onConflict: "stripe_charge_id" },
  );

  // Apply gift card burn when present
  const giftCardId = intent.metadata.gift_card_id;
  const giftCardCents = Number(intent.metadata.gift_card_cents ?? 0);
  if (giftCardId && giftCardCents > 0 && intent.status === "succeeded") {
    const { data: card } = await admin
      .from("gift_cards")
      .select("balance_cents")
      .eq("id", giftCardId)
      .maybeSingle();
    if (card) {
      await admin
        .from("gift_cards")
        .update({
          balance_cents: Math.max(0, card.balance_cents - giftCardCents),
        })
        .eq("id", giftCardId);
    }
  }

  // Increment discount redemption
  const discountId = intent.metadata.discount_code_id;
  if (discountId && intent.status === "succeeded") {
    const { data: discount } = await admin
      .from("discount_codes")
      .select("redemption_count")
      .eq("id", discountId)
      .maybeSingle();
    if (discount) {
      await admin
        .from("discount_codes")
        .update({ redemption_count: discount.redemption_count + 1 })
        .eq("id", discountId);
    }
  }
}

async function markPaymentFromIntent(
  intent: Stripe.PaymentIntent,
  status: Enums<"payment_status">,
) {
  const admin = createAdminClient();
  const paymentId = intent.metadata.payment_id;

  if (paymentId) {
    await admin
      .from("payment_intents")
      .update({
        status,
        stripe_payment_intent_id: intent.id,
      })
      .eq("id", paymentId);
  } else {
    await admin
      .from("payment_intents")
      .update({ status })
      .eq("stripe_payment_intent_id", intent.id);
  }

  if (intent.metadata.kind === "tip" && intent.metadata.tip_id) {
    await admin
      .from("tips")
      .update({ status })
      .eq("id", intent.metadata.tip_id);
  }

  if (status === "succeeded" || status === "processing") {
    await upsertTransactionFromIntent(intent);
  }

  // Never mark appointment paid except on succeeded webhook
  if (
    status === "succeeded" &&
    intent.metadata.appointment_id &&
    intent.metadata.kind !== "tip"
  ) {
    const { data: payment } = paymentId
      ? await admin
          .from("payment_intents")
          .select("amount_cents, appointment_id")
          .eq("id", paymentId)
          .maybeSingle()
      : { data: null };

    if (payment?.appointment_id) {
      const { data: appt } = await admin
        .from("appointments")
        .select("amount_paid_cents, total_cents")
        .eq("id", payment.appointment_id)
        .maybeSingle();

      if (appt) {
        const paid = (appt.amount_paid_cents ?? 0) + (payment.amount_cents ?? 0);
        await admin
          .from("appointments")
          .update({ amount_paid_cents: paid })
          .eq("id", payment.appointment_id);
      }
    }

    await admin.rpc("confirm_appointment_payment", {
      p_appointment_id: intent.metadata.appointment_id,
      p_changed_by: null,
      p_reason: "stripe_webhook",
    });
  }
}

export async function constructStripeEvent(
  body: string,
  signature: string,
  secretKind: "platform" | "connect" = "platform",
): Promise<Stripe.Event> {
  const env = getServerEnv();
  const stripe = getStripe();
  const secret =
    secretKind === "connect"
      ? env.STRIPE_CONNECT_WEBHOOK_SECRET ?? env.STRIPE_WEBHOOK_SECRET
      : env.STRIPE_WEBHOOK_SECRET;

  if (!secret) {
    throw new Error("Stripe webhook secret is not configured");
  }

  return stripe.webhooks.constructEvent(body, signature, secret);
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  const claimed = await claimWebhookEvent({
    eventId: event.id,
    eventType: event.type,
    payload: event as unknown as Json,
  });

  if (!claimed) {
    // Duplicate — reject silently (already processed)
    return;
  }

  try {
    switch (event.type) {
      case "account.updated": {
        const account = event.data.object as Stripe.Account;
        await syncConnectAccount(account.id);
        break;
      }

      case "payment_intent.created":
      case "payment_intent.processing":
      case "payment_intent.succeeded":
      case "payment_intent.payment_failed": {
        const intent = event.data.object as Stripe.PaymentIntent;
        const status =
          event.type === "payment_intent.created"
            ? "pending"
            : event.type === "payment_intent.processing"
              ? "processing"
              : event.type === "payment_intent.succeeded"
                ? "succeeded"
                : "failed";
        await markPaymentFromIntent(intent, status);
        break;
      }

      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const admin = createAdminClient();

        if (session.mode === "subscription") {
          const studioId = session.metadata?.studio_id;
          const planId = session.metadata?.plan_id;
          const subId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription?.id;
          if (studioId && planId && subId) {
            await admin.from("studio_subscriptions").upsert(
              {
                studio_id: studioId,
                plan_id: planId,
                stripe_subscription_id: subId,
                status: "active",
                current_period_start: new Date().toISOString(),
              },
              { onConflict: "studio_id" },
            );
          }
          break;
        }

        const paymentIntentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id;

        if (session.metadata?.kind === "tip" && session.metadata.tip_id) {
          await admin
            .from("tips")
            .update({ status: "succeeded" })
            .eq("id", session.metadata.tip_id);
        }

        if (session.metadata?.payment_id) {
          await admin
            .from("payment_intents")
            .update({
              status: "succeeded",
              stripe_checkout_session_id: session.id,
              stripe_payment_intent_id: paymentIntentId ?? undefined,
            })
            .eq("id", session.metadata.payment_id);
        }

        if (
          session.metadata?.appointment_id &&
          session.metadata?.kind !== "tip"
        ) {
          await admin.rpc("confirm_appointment_payment", {
            p_appointment_id: session.metadata.appointment_id,
            p_changed_by: null,
            p_reason: "checkout_session_completed",
          });
        }
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        const admin = createAdminClient();
        const paymentIntentId =
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id;
        if (!paymentIntentId) break;

        const status: Enums<"payment_status"> = charge.refunded
          ? "refunded"
          : "partially_refunded";

        await admin
          .from("payment_intents")
          .update({ status })
          .eq("stripe_payment_intent_id", paymentIntentId);

        const refunds = charge.refunds?.data ?? [];
        for (const refund of refunds) {
          const { data: payment } = await admin
            .from("payment_intents")
            .select("id, studio_id")
            .eq("stripe_payment_intent_id", paymentIntentId)
            .maybeSingle();
          if (!payment) continue;

          await admin.from("refunds").upsert(
            {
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
              reason: refund.reason ?? null,
            },
            { onConflict: "stripe_refund_id" },
          );
        }
        break;
      }

      case "charge.dispute.created": {
        const dispute = event.data.object as Stripe.Dispute;
        const admin = createAdminClient();
        const paymentIntentId =
          typeof dispute.payment_intent === "string"
            ? dispute.payment_intent
            : dispute.payment_intent?.id;
        if (paymentIntentId) {
          await admin
            .from("payment_intents")
            .update({
              metadata: {
                dispute_id: dispute.id,
                dispute_status: dispute.status,
              },
            })
            .eq("stripe_payment_intent_id", paymentIntentId);
        }
        logPaymentError("dispute.created", new Error(dispute.reason ?? "dispute"), {
          dispute_id: dispute.id,
        });
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const admin = createAdminClient();
        const studioId = sub.metadata.studio_id;
        if (!studioId) break;

        const statusMap: Record<string, Enums<"subscription_status">> = {
          trialing: "trialing",
          active: "active",
          past_due: "past_due",
          canceled: "cancelled",
          unpaid: "past_due",
          incomplete: "incomplete",
          incomplete_expired: "cancelled",
          paused: "cancelled",
        };

        await admin
          .from("studio_subscriptions")
          .update({
            stripe_subscription_id: sub.id,
            status: statusMap[sub.status] ?? "active",
            cancel_at_period_end: sub.cancel_at_period_end,
          })
          .eq("studio_id", studioId);
        break;
      }

      case "invoice.paid":
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const admin = createAdminClient();
        const subRef = (
          invoice as Stripe.Invoice & {
            subscription?: string | { id: string } | null;
          }
        ).subscription;
        const subId =
          typeof subRef === "string" ? subRef : subRef?.id ?? null;

        if (subId) {
          await admin
            .from("studio_subscriptions")
            .update({
              status:
                event.type === "invoice.paid" ? "active" : "past_due",
            })
            .eq("stripe_subscription_id", subId);
        }
        break;
      }

      case "payout.paid":
      case "payout.failed": {
        const payout = event.data.object as Stripe.Payout;
        const admin = createAdminClient();
        const accountId =
          typeof event.account === "string" ? event.account : null;

        let studioId: string | null = null;
        if (accountId) {
          const { data: connect } = await admin
            .from("connected_accounts")
            .select("studio_id")
            .eq("stripe_account_id", accountId)
            .maybeSingle();
          studioId = connect?.studio_id ?? null;
        }

        if (studioId) {
          const { data: connect } = await admin
            .from("connected_accounts")
            .select("id")
            .eq("studio_id", studioId)
            .maybeSingle();

          if (connect) {
            await admin.from("payouts").upsert(
              {
                studio_id: studioId,
                connected_account_id: connect.id,
                stripe_payout_id: payout.id,
                amount_cents: Math.abs(payout.amount),
                currency: payout.currency,
                status: event.type === "payout.paid" ? "paid" : "failed",
                arrival_date: payout.arrival_date
                  ? new Date(payout.arrival_date * 1000)
                      .toISOString()
                      .slice(0, 10)
                  : null,
              },
              { onConflict: "stripe_payout_id" },
            );
          }
        }
        break;
      }

      default:
        break;
    }
  } catch (err) {
    logPaymentError(`webhook:${event.type}`, err, { event_id: event.id });
    throw err;
  }
}
