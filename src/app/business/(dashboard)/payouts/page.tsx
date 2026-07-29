import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import { BusinessPayoutDashboard } from "@/features/payments/payout-dashboard";

export default async function PayoutsPage() {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");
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
        .select("amount_cents, application_fee_cents, net_cents, status, currency")
        .eq("studio_id", studio.id)
        .limit(100),
    ]);

  const totals = (transactions ?? []).reduce(
    (acc, row) => {
      if (["succeeded", "partially_refunded"].includes(row.status)) {
        acc.grossCents += row.amount_cents;
        acc.feeCents += row.application_fee_cents;
        acc.netCents += row.net_cents;
      }
      return acc;
    },
    { grossCents: 0, feeCents: 0, netCents: 0, currency: studio.currency },
  );

  return (
    <>
      <PageHeader
        title="Payouts"
        description="Stripe Connect Express payout status for your studio."
      />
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
    </>
  );
}
