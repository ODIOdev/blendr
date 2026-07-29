import { NextResponse } from "next/server";
import {
  constructStripeEvent,
  handleStripeEvent,
} from "@/lib/stripe/webhooks";
import { logPaymentError } from "@/lib/stripe/idempotency";

export const runtime = "nodejs";

/** @deprecated Prefer POST /api/stripe/webhook */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const body = await request.text();
  const connectAccount = request.headers.get("stripe-account");

  try {
    const event = await constructStripeEvent(
      body,
      signature,
      connectAccount ? "connect" : "platform",
    );
    await handleStripeEvent(event);
    return NextResponse.json({ received: true });
  } catch (err) {
    logPaymentError("legacy_webhook_route", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook error" },
      { status: 400 },
    );
  }
}
