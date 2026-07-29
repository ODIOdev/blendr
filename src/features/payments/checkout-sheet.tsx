"use client";

import { useMemo, useState } from "react";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

const publishableKey =
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";

const stripePromise = publishableKey
  ? loadStripe(publishableKey)
  : null;

function CheckoutForm({
  amountCents,
  currency,
  onSuccess,
  onError,
}: {
  amountCents: number;
  currency: string;
  onSuccess: () => void;
  onError: (message: string) => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [pending, setPending] = useState(false);

  async function pay() {
    if (!stripe || !elements) return;
    setPending(true);
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: "if_required",
      confirmParams: {
        return_url: `${window.location.origin}/payments/status`,
      },
    });
    setPending(false);

    if (error) {
      onError(error.message ?? "Payment failed");
      return;
    }

    if (
      paymentIntent?.status === "succeeded" ||
      paymentIntent?.status === "processing"
    ) {
      // Authoritative confirmation still comes from webhook
      onSuccess();
      return;
    }

    onError(`Payment status: ${paymentIntent?.status ?? "unknown"}`);
  }

  return (
    <div className="space-y-4">
      <PaymentElement />
      <Button
        className="w-full bg-[var(--blendr-royal)]"
        disabled={!stripe || pending}
        onClick={pay}
      >
        {pending
          ? "Processing…"
          : `Pay ${formatMoney(amountCents, currency)}`}
      </Button>
      <p className="text-xs text-[var(--blendr-deep)]/50">
        Your appointment is confirmed only after Blendr receives a Stripe
        webhook — not from this screen alone.
      </p>
    </div>
  );
}

export function CheckoutSheet({
  open,
  onOpenChange,
  clientSecret,
  amountCents,
  currency,
  title = "Checkout",
  onPaid,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientSecret: string | null;
  amountCents: number;
  currency: string;
  title?: string;
  onPaid?: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const options = useMemo(
    () =>
      clientSecret
        ? {
            clientSecret,
            appearance: { theme: "stripe" as const },
          }
        : undefined,
    [clientSecret],
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="mt-6">
          {!stripePromise || !clientSecret || !options ? (
            <p className="text-sm text-[var(--blendr-deep)]/60">
              Payment form unavailable. Check Stripe publishable key
              configuration.
            </p>
          ) : (
            <Elements stripe={stripePromise} options={options}>
              <CheckoutForm
                amountCents={amountCents}
                currency={currency}
                onSuccess={() => {
                  onPaid?.();
                  onOpenChange(false);
                }}
                onError={setError}
              />
            </Elements>
          )}
          {error ? (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
