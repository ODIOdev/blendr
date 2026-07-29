import Link from "next/link";
import {
  CalendarDays,
  CircleDollarSign,
  UserPlus,
  Percent,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { AppointmentCard } from "@/components/shared/appointment-card";
import { PaymentCard } from "@/components/shared/payment-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/money";
import { formatSlot } from "@/lib/dates";
import { rel } from "@/lib/supabase/rel";
import { redirect } from "next/navigation";
import { format, startOfWeek, endOfWeek, startOfDay, endOfDay } from "date-fns";

export default async function BusinessOverviewPage() {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");

  const supabase = await createClient();
  const todayStart = startOfDay(new Date()).toISOString();
  const todayEnd = endOfDay(new Date()).toISOString();
  const weekStart = startOfWeek(new Date()).toISOString();
  const weekEnd = endOfWeek(new Date()).toISOString();

  const [
    { data: todayAppts },
    { count: weekCount },
    { data: weekAppts },
    { data: payments },
    { data: tips },
    { count: clientCount },
    { data: cancelled },
    { data: staff },
  ] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "*, client_profiles(full_name), appointment_services(service_name, line_total_cents)",
      )
      .eq("studio_id", studio.id)
      .gte("starts_at", todayStart)
      .lte("starts_at", todayEnd)
      .is("deleted_at", null)
      .order("starts_at", { ascending: true }),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("studio_id", studio.id)
      .gte("starts_at", weekStart)
      .lte("starts_at", weekEnd)
      .is("deleted_at", null),
    supabase
      .from("appointments")
      .select("total_cents, status")
      .eq("studio_id", studio.id)
      .gte("starts_at", weekStart)
      .lte("starts_at", weekEnd)
      .is("deleted_at", null),
    supabase
      .from("transactions")
      .select("*")
      .eq("studio_id", studio.id)
      .order("processed_at", { ascending: false })
      .limit(5),
    supabase
      .from("tips")
      .select("amount_cents")
      .eq("studio_id", studio.id)
      .eq("status", "succeeded")
      .gte("created_at", weekStart),
    supabase
      .from("studio_clients")
      .select("id", { count: "exact", head: true })
      .eq("studio_id", studio.id),
    supabase
      .from("appointments")
      .select("id, status")
      .eq("studio_id", studio.id)
      .gte("starts_at", weekStart)
      .lte("starts_at", weekEnd)
      .in("status", [
        "cancelled_by_client",
        "cancelled_by_business",
        "no_show",
      ]),
    supabase
      .from("staff_profiles")
      .select("id")
      .eq("studio_id", studio.id)
      .is("deleted_at", null),
  ]);

  const revenueCents = (weekAppts ?? [])
    .filter(
      (a) =>
        ![
          "cancelled_by_client",
          "cancelled_by_business",
          "no_show",
        ].includes(a.status),
    )
    .reduce((sum, a) => sum + (a.total_cents ?? 0), 0);
  const tipCents = (tips ?? []).reduce((s, t) => s + t.amount_cents, 0);
  const totalWeek = weekCount ?? 0;
  const cancelRate =
    totalWeek > 0
      ? Math.round(((cancelled?.length ?? 0) / totalWeek) * 100)
      : 0;
  const staffCount = staff?.length ?? 0;
  const utilization =
    staffCount > 0
      ? Math.min(100, Math.round(((todayAppts?.length ?? 0) / (staffCount * 8)) * 100))
      : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description={`${studio.name} · ${format(new Date(), "EEEE, MMM d")}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="min-h-11">
              <Link href="/business/calendar">Open calendar</Link>
            </Button>
            <Button asChild className="min-h-11 bg-blue-600">
              <Link href="/business/appointments">New booking</Link>
            </Button>
          </div>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Today"
          value={String(todayAppts?.length ?? 0)}
          hint="Appointments"
          icon={CalendarDays}
        />
        <StatCard
          label="This week"
          value={String(weekCount ?? 0)}
          hint="Bookings"
          icon={CalendarDays}
        />
        <StatCard
          label="Revenue"
          value={formatMoney(revenueCents, studio.currency)}
          hint="Week total"
          icon={CircleDollarSign}
        />
        <StatCard
          label="Tips"
          value={formatMoney(tipCents, studio.currency)}
          hint="Succeeded this week"
          icon={CircleDollarSign}
        />
        <StatCard
          label="Clients"
          value={String(clientCount ?? 0)}
          hint="In your book"
          icon={UserPlus}
        />
        <StatCard
          label="Cancellations"
          value={`${cancelRate}%`}
          hint="This week"
          icon={Percent}
        />
        <StatCard
          label="Utilization"
          value={`${utilization}%`}
          hint="Staff today (est.)"
          icon={Users}
        />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <PageHeader
            title="Today’s schedule"
            className="mb-3"
            actions={
              <Button asChild variant="ghost" size="sm" className="min-h-11">
                <Link href="/business/calendar">Calendar</Link>
              </Button>
            }
          />
          {todayAppts?.length ? (
            <div className="space-y-3">
              {todayAppts.map((appt) => {
                const client = rel<{ full_name: string } | null>(
                  appt.client_profiles,
                );
                const lines = rel<
                  | { service_name: string; line_total_cents: number }[]
                  | null
                >(appt.appointment_services);
                return (
                  <AppointmentCard
                    key={appt.id}
                    href={`/business/appointments/${appt.id}`}
                    title={client?.full_name ?? "Client"}
                    subtitle={lines?.[0]?.service_name}
                    startsAtLabel={formatSlot(new Date(appt.starts_at))}
                    status={appt.status}
                    amountCents={appt.total_cents}
                    currency={appt.currency}
                  />
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="No appointments today"
              description="Your schedule is clear."
            />
          )}
        </div>

        <div>
          <PageHeader
            title="Recent payments"
            className="mb-3"
            actions={
              <Button asChild variant="ghost" size="sm" className="min-h-11">
                <Link href="/business/payments">All payments</Link>
              </Button>
            }
          />
          {payments?.length ? (
            <div className="space-y-3">
              {payments.map((p) => (
                <PaymentCard
                  key={p.id}
                  label="Transaction"
                  amountCents={p.amount_cents}
                  feeCents={p.application_fee_cents}
                  currency={p.currency}
                  status={p.status}
                  dateLabel={
                    p.processed_at
                      ? format(new Date(p.processed_at), "MMM d · h:mm a")
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No payments yet"
              description="Completed charges will appear here."
            />
          )}
        </div>
      </section>

      <section>
        <PageHeader title="Quick actions" className="mb-3" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/business/clients", label: "Add client" },
            { href: "/business/services", label: "Edit services" },
            { href: "/business/staff", label: "Manage staff" },
            { href: "/business/promotions", label: "Create promo" },
          ].map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="blendr-card flex min-h-14 items-center justify-center px-4 text-sm font-medium hover:border-blue-500/40"
            >
              {a.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
