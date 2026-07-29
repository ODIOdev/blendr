import { redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import { ConnectButton } from "@/features/payments/connect-button";
import { BillingPortalButton } from "@/features/payments/billing-portal-button";
import { PublishToggle } from "@/features/studios/publish-toggle";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ connect?: string }>;
}) {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");
  const params = await searchParams;

  const supabase = await createClient();
  const { data: connect } = await supabase
    .from("connected_accounts")
    .select("*")
    .eq("studio_id", studio.id)
    .maybeSingle();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Payouts, publishing, and booking link."
      />

      {params.connect === "return" ? (
        <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Stripe Connect onboarding returned successfully. Status will update via webhook.
        </p>
      ) : null}
      {params.connect === "refresh" ? (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Onboarding link expired. Start Connect again below.
        </p>
      ) : null}

      <div className="grid gap-4">
        <section className="blendr-card space-y-3 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[var(--blendr-deep)]">
                Public booking
              </h3>
              <p className="text-sm text-[var(--blendr-deep)]/60">
                <Link
                  href={`/book/${studio.slug}`}
                  className="text-[var(--blendr-royal)] underline-offset-2 hover:underline"
                >
                  /book/{studio.slug}
                </Link>
              </p>
            </div>
            <PublishToggle studioId={studio.id} isPublished={studio.is_published} />
          </div>
        </section>

        <section className="blendr-card space-y-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-[var(--blendr-deep)]">
                Stripe Connect
              </h3>
              <p className="mt-1 text-sm text-[var(--blendr-deep)]/60">
                Express account for payouts. Application fees are collected by
                Blendr.
              </p>
            </div>
            <Badge variant="secondary">
              {connect?.status?.replaceAll("_", " ") ?? "not started"}
            </Badge>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-[var(--blendr-deep)]/50">Charges</dt>
              <dd className="font-medium">
                {connect?.charges_enabled ? "Enabled" : "Disabled"}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--blendr-deep)]/50">Payouts</dt>
              <dd className="font-medium">
                {connect?.payouts_enabled ? "Enabled" : "Disabled"}
              </dd>
            </div>
          </dl>
          <ConnectButton studioId={studio.id} />
          <p className="text-sm text-[var(--blendr-deep)]/55">
            View payouts and transactions in{" "}
            <Link
              href="/business/payments"
              className="text-[var(--blendr-royal)] underline-offset-2 hover:underline"
            >
              Payments
            </Link>
            .
          </p>
        </section>

        <section className="blendr-card space-y-4 p-5">
          <div>
            <h3 className="font-semibold text-[var(--blendr-deep)]">
              Blendr subscription
            </h3>
            <p className="mt-1 text-sm text-[var(--blendr-deep)]/60">
              Update payment method or cancel via the Stripe Customer Portal.
            </p>
          </div>
          <BillingPortalButton />
        </section>
      </div>
    </>
  );
}
