import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { AppointmentCard } from "@/components/shared/appointment-card";
import { ScreenState } from "@/components/shared/screen-state";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatSlot } from "@/lib/dates";
import { TipButton } from "@/features/tips/tip-button";
import { rel } from "@/lib/supabase/rel";

export default async function AppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await requireUser();
  const { id } = await params;
  const supabase = await createClient();

  const { data: clientProfile } = await supabase
    .from("client_profiles")
    .select("id")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  const { data: appt } = clientProfile
    ? await supabase
        .from("appointments")
        .select("*, appointment_services(service_name), studios(name, slug)")
        .eq("id", id)
        .eq("client_profile_id", clientProfile.id)
        .maybeSingle()
    : { data: null };

  if (!appt) notFound();

  const lines = rel<{ service_name: string }[] | null>(appt.appointment_services);
  const studio = rel<{ name: string; slug: string } | null>(appt.studios);

  return (
    <>
      <PageHeader
        title="Appointment"
        description={formatSlot(new Date(appt.starts_at))}
      />
      <AppointmentCard
        title={lines?.[0]?.service_name ?? "Service"}
        subtitle={studio?.name}
        startsAtLabel={formatSlot(new Date(appt.starts_at))}
        status={appt.status}
        amountCents={appt.total_cents}
        currency={appt.currency}
        actions={
          appt.status === "completed" ? (
            <TipButton appointmentId={appt.id} baseAmountCents={appt.total_cents ?? 0} />
          ) : null
        }
      />
    </>
  );
}
