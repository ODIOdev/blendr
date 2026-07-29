import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { getStudioAnalytics } from "@/features/analytics/studio";
import { formatMoney } from "@/lib/money";
import {
  CircleDollarSign,
  CalendarCheck,
  UserPlus,
  Percent,
} from "lucide-react";

export default async function BusinessAnalyticsPage() {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");

  const analytics = await getStudioAnalytics(studio.id, studio.currency);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Analytics"
        description="Last 30 days · aggregated server-side."
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Gross revenue"
          value={formatMoney(analytics.grossRevenueCents, analytics.currency)}
          icon={CircleDollarSign}
        />
        <StatCard
          label="Net revenue"
          value={formatMoney(analytics.netRevenueCents, analytics.currency)}
          icon={CircleDollarSign}
        />
        <StatCard
          label="Tips"
          value={formatMoney(analytics.tipsCents, analytics.currency)}
        />
        <StatCard
          label="Refunds"
          value={formatMoney(analytics.refundsCents, analytics.currency)}
        />
        <StatCard
          label="Avg appointment"
          value={formatMoney(
            analytics.averageAppointmentValueCents,
            analytics.currency,
          )}
        />
        <StatCard
          label="Completed"
          value={String(analytics.completedAppointments)}
          icon={CalendarCheck}
        />
        <StatCard
          label="Cancelled"
          value={String(analytics.cancelledAppointments)}
        />
        <StatCard label="No-shows" value={String(analytics.noShows)} />
        <StatCard
          label="New clients"
          value={String(analytics.newClients)}
          icon={UserPlus}
        />
        <StatCard
          label="Returning"
          value={String(analytics.returningClients)}
        />
        <StatCard
          label="Utilization"
          value={`${analytics.staffUtilizationPct}%`}
          icon={Percent}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="blendr-card p-5">
          <h3 className="font-semibold">Revenue by service</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {analytics.revenueByService.map((row) => (
              <li key={row.name} className="flex justify-between gap-3">
                <span className="truncate">{row.name}</span>
                <span className="font-medium">
                  {formatMoney(row.cents, analytics.currency)}
                </span>
              </li>
            ))}
            {!analytics.revenueByService.length ? (
              <li className="text-muted-foreground">No completed services.</li>
            ) : null}
          </ul>
        </section>
        <section className="blendr-card p-5">
          <h3 className="font-semibold">Revenue by staff</h3>
          <ul className="mt-4 space-y-2 text-sm">
            {analytics.revenueByStaff.map((row) => (
              <li key={row.name} className="flex justify-between gap-3">
                <span className="truncate">{row.name}</span>
                <span className="font-medium">
                  {formatMoney(row.cents, analytics.currency)}
                </span>
              </li>
            ))}
            {!analytics.revenueByStaff.length ? (
              <li className="text-muted-foreground">No staff revenue yet.</li>
            ) : null}
          </ul>
        </section>
      </div>
    </div>
  );
}
