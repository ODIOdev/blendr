import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { AppointmentCard } from "@/components/shared/appointment-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatSlot } from "@/lib/dates";
import { rel } from "@/lib/supabase/rel";

export default async function ClientAppointmentsPage() {
  const { user } = await requireUser();
  const supabase = await createClient();

  const { data: clientProfile } = await supabase
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  const { data: appointments } = clientProfile
    ? await supabase
        .from("appointments")
        .select("*, appointment_services(service_name), studios(name, slug)")
        .eq("client_profile_id", clientProfile.id)
        .is("deleted_at", null)
        .order("starts_at", { ascending: false })
        .limit(40)
    : { data: [] };

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Upcoming and past visits."
        actions={
          <Button asChild className="min-h-11 bg-blue-600">
            <Link href="/client/explore">Book</Link>
          </Button>
        }
      />
      {appointments?.length ? (
        <div className="space-y-3">
          {appointments.map((appt) => {
            const lines = rel<{ service_name: string }[] | null>(
              appt.appointment_services,
            );
            const studio = rel<{ name: string; slug: string } | null>(
              appt.studios,
            );
            return (
              <AppointmentCard
                key={appt.id}
                href={`/client/appointments/${appt.id}`}
                title={lines?.[0]?.service_name ?? "Service"}
                subtitle={studio?.name}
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
          title="No appointments yet"
          description="When you book a studio on Blendr, your visits appear here."
          action={
            <Button asChild className="min-h-11 bg-blue-600">
              <Link href="/client/explore">Explore studios</Link>
            </Button>
          }
        />
      )}
    </>
  );
}
