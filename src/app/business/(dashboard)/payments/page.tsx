import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import { BusinessPayoutDashboard } from "@/features/payments/payout-dashboard";
import { TransactionHistoryTable } from "@/features/payments/transaction-table";

export default async function BusinessPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; refresh?: string }>;
}) {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");
  const params = await searchParams;

  const supabase = await createClient();

  const [{ data: connect }, { data: payouts }, { data: transactions }] =
    await Promise.all([
      supabase
        .from("connected_accounts")
        .select("*")
        .eq("studio_id", studio.id)
        .maybeSingle(),
      supabase
        .from("payouts")
        .select("*")
        .eq("studio_id", studio.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("transactions")
        .select("*")
        .eq("studio_id", studio.id)
        .order("processed_at", { ascending: false })
        .limit(50),
    ]);

  const rows = transactions ?? [];
  const totals = rows.reduce(
    (acc, row) => {
      if (["succeeded", "partially_refunded"].includes(row.status)) {
        acc.grossCents += row.amount_cents;
        acc.feeCents += row.application_fee_cents;
        acc.netCents += row.net_cents;
      }
      return acc;
    },
    { grossCents: 0, feeCents: 0, netCents: 0, currency: "usd" },
  );

  return (
    <>
      <PageHeader
        title="Payments"
        description="Connect payouts, platform fees, and transaction history."
      />

      {params.connected ? (
        <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Stripe Connect returned successfully. Account status updates via
          webhook.
        </p>
      ) : null}
      {params.refresh ? (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Onboarding link expired. Start Connect again below.
        </p>
      ) : null}

      <BusinessPayoutDashboard
        studioId={studio.id}
        connectStatus={{
          connected: Boolean(connect?.stripe_account_id),
          chargesEnabled: Boolean(connect?.charges_enabled),
          payoutsEnabled: Boolean(connect?.payouts_enabled),
          detailsSubmitted: Boolean(connect?.details_submitted),
          stripeAccountId: connect?.stripe_account_id ?? null,
        }}
        payouts={payouts ?? []}
        totals={totals}
      />

      <section className="mt-8 space-y-3">
        <h2 className="text-lg font-semibold text-[var(--blendr-deep)]">
          Transaction history
        </h2>
        <TransactionHistoryTable studioId={studio.id} rows={rows} />
      </section>
    </>
  );
}
