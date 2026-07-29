import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { bpsToPercent } from "@/lib/money";
import { PlatformFeeForm } from "@/features/payments/platform-fee-form";
import { Building2, Users, Receipt, Flag } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

export default async function AdminDashboardPage() {
  await requireRole("platform_admin");
  const admin = createAdminClient();

  const [
    { data: settings },
    { data: studios },
    { count: userCount },
    { count: txnCount },
  ] = await Promise.all([
    admin
      .from("platform_fees")
      .select("*")
      .eq("is_default", true)
      .maybeSingle(),
    admin
      .from("studios")
      .select("id, name, slug, is_published, created_at")
      .order("created_at", { ascending: false })
      .limit(8),
    admin.from("profiles").select("*", { count: "exact", head: true }),
    admin.from("transactions").select("*", { count: "exact", head: true }),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description="Platform health, fees, and studio activity."
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={String(userCount ?? 0)}
          icon={Users}
        />
        <StatCard
          label="Studios"
          value={String(studios?.length ?? 0)}
          hint="Recent sample"
          icon={Building2}
        />
        <StatCard
          label="Transactions"
          value={String(txnCount ?? 0)}
          icon={Receipt}
        />
        <StatCard
          label="Booking fee"
          value={bpsToPercent(settings?.application_fee_bps ?? 250)}
          icon={Flag}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="blendr-card p-5">
          <h3 className="font-semibold">Application fees</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Booking {bpsToPercent(settings?.application_fee_bps ?? 250)} · Tips{" "}
            {bpsToPercent(settings?.tip_application_fee_bps ?? 250)}
          </p>
          <div className="mt-4">
            <PlatformFeeForm
              applicationFeeBps={settings?.application_fee_bps ?? 250}
              tipApplicationFeeBps={settings?.tip_application_fee_bps ?? 250}
            />
          </div>
        </section>

        <section className="blendr-card p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Recent studios</h3>
            <Link
              href="/admin/studios"
              className="text-sm font-medium text-blue-600"
            >
              View all
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border">
            {(studios ?? []).map((s) => (
              <li
                key={s.id}
                className="flex min-h-11 items-center justify-between py-2 text-sm"
              >
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">/{s.slug}</p>
                </div>
                <span className="text-xs text-muted-foreground">
                  {format(new Date(s.created_at), "MMM d")}
                </span>
              </li>
            ))}
            {!studios?.length ? (
              <li className="py-6 text-sm text-muted-foreground">
                No studios yet.
              </li>
            ) : null}
          </ul>
        </section>
      </div>
    </div>
  );
}
