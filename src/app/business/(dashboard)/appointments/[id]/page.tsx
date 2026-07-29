import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import { AppointmentActions } from "@/features/bookings/appointment-actions";
import { CollectBalanceButton } from "@/features/payments/collect-balance-button";
import { formatMoney } from "@/lib/money";
import { formatSlot } from "@/lib/dates";
import { rel } from "@/lib/supabase/rel";

export default async function AppointmentDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");

  const { id } = await params;
  const supabase = await createClient();

  const { data: appt } = await supabase
    .from("appointments")
    .select(
      "*, client_profiles(full_name, email, phone), staff_profiles(display_name), appointment_services(*), appointment_status_history(from_status, to_status, reason, created_at), appointment_cancellations(reason, fee_cents, fee_waived)",
    )
    .eq("id", id)
    .eq("studio_id", studio.id)
    .maybeSingle();

  if (!appt) notFound();

  const client = rel<{
    full_name: string;
    email: string | null;
    phone: string | null;
  } | null>(appt.client_profiles);
  const staff = rel<{ display_name: string } | null>(appt.staff_profiles);
  const lines = rel<
    | {
        service_name: string;
        line_total_cents: number;
        duration_minutes: number;
      }[]
    | null
  >(appt.appointment_services);
  const history = rel<
    | {
        from_status: string | null;
        to_status: string;
        reason: string | null;
        created_at: string;
      }[]
    | null
  >(appt.appointment_status_history);

  return (
    <>
      <PageHeader
        title="Appointment details"
        description={formatSlot(new Date(appt.starts_at))}
        actions={
          <Button asChild variant="outline">
            <Link href="/business/appointments">Back to schedule</Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <article className="blendr-card space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{client?.full_name}</h2>
              <p className="text-sm text-[var(--blendr-deep)]/60">
                {[client?.email, client?.phone].filter(Boolean).join(" · ")}
              </p>
            </div>
            <Badge variant="secondary">
              {appt.status.replaceAll("_", " ")}
            </Badge>
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[var(--blendr-deep)]/50">Staff</dt>
              <dd className="font-medium">{staff?.display_name}</dd>
            </div>
            <div>
              <dt className="text-[var(--blendr-deep)]/50">Timezone</dt>
              <dd className="font-medium">{appt.timezone}</dd>
            </div>
            <div>
              <dt className="text-[var(--blendr-deep)]/50">Total</dt>
              <dd className="font-medium">
                {formatMoney(appt.total_cents ?? 0, appt.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--blendr-deep)]/50">Paid</dt>
              <dd className="font-medium">
                {formatMoney(appt.amount_paid_cents ?? 0, appt.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--blendr-deep)]/50">Deposit</dt>
              <dd className="font-medium">
                {formatMoney(appt.deposit_cents ?? 0, appt.currency)}
              </dd>
            </div>
          </dl>

          {(appt.total_cents ?? 0) > (appt.amount_paid_cents ?? 0) ? (
            <CollectBalanceButton
              studioId={studio.id}
              appointmentId={appt.id}
              amountHintCents={
                (appt.total_cents ?? 0) - (appt.amount_paid_cents ?? 0)
              }
              currency={appt.currency}
            />
          ) : null}

          <div>
            <h3 className="text-sm font-semibold">Services</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {lines?.map((line, i) => (
                <li key={`${line.service_name}-${i}`} className="flex justify-between">
                  <span>
                    {line.service_name} · {line.duration_minutes}m
                  </span>
                  <span>{formatMoney(line.line_total_cents, appt.currency)}</span>
                </li>
              ))}
            </ul>
          </div>

          {appt.notes_client ? (
            <div>
              <h3 className="text-sm font-semibold">Client notes</h3>
              <p className="mt-1 text-sm text-[var(--blendr-deep)]/70">
                {appt.notes_client}
              </p>
            </div>
          ) : null}

          <div>
            <h3 className="text-sm font-semibold">Status history</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {history
                ?.slice()
                .sort((a, b) => b.created_at.localeCompare(a.created_at))
                .map((h, i) => (
                  <li key={`${h.created_at}-${i}`} className="text-[var(--blendr-deep)]/65">
                    {h.from_status ?? "—"} → {h.to_status}
                    {h.reason ? ` (${h.reason})` : ""}
                  </li>
                ))}
            </ul>
          </div>
        </article>

        <aside className="blendr-card p-5">
          <h3 className="mb-3 font-semibold">Actions</h3>
          <AppointmentActions
            appointmentId={appt.id}
            studioId={studio.id}
            status={appt.status}
          />
        </aside>
      </div>
    </>
  );
}
