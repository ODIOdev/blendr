import { PaymentStatusScreen } from "@/features/payments/status-receipt";

export default async function PaymentStatusPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    amount?: string;
    currency?: string;
    kind?: string;
    payment_intent?: string;
    redirect_status?: string;
  }>;
}) {
  const params = await searchParams;
  const status =
    params.redirect_status ??
    params.status ??
    (params.payment_intent ? "processing" : "pending");

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg items-center px-4 py-12">
      <PaymentStatusScreen
        status={status}
        amountCents={params.amount ? Number(params.amount) : null}
        currency={params.currency ?? "usd"}
        kind={params.kind}
      />
    </main>
  );
}
