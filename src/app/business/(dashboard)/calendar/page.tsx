import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { requireUser } from "@/lib/auth";
import { getOwnedStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import {
  BookingCalendar,
  type CalendarAppointment,
} from "@/features/bookings/calendar";
import { rel } from "@/lib/supabase/rel";

export default async function BusinessCalendarPage() {
  await requireUser();
  const studio = await getOwnedStudio();
  if (!studio) redirect("/onboarding");

  const supabase = await createClient();
  const { data: rows, error } = await supabase
    .from("appointments")
    .select(
      "id, studio_id, starts_at, ends_at, status, total_cents, currency, client_profiles(full_name), staff_profiles(display_name), appointment_services(service_name)",
    )
    .eq("studio_id", studio.id)
    .is("deleted_at", null)
    .order("starts_at", { ascending: true })
    .limit(500);

  const appointments: CalendarAppointment[] =
    rows?.map((row) => {
      const client = rel<{ full_name: string } | null>(row.client_profiles);
      const staff = rel<{ display_name: string } | null>(row.staff_profiles);
      const lines = rel<{ service_name: string }[] | null>(
        row.appointment_services,
      );
      return {
        id: row.id,
        studio_id: row.studio_id,
        starts_at: row.starts_at,
        ends_at: row.ends_at,
        status: row.status,
        total_cents: row.total_cents,
        currency: row.currency,
        client_name: client?.full_name ?? "Client",
        staff_name: staff?.display_name ?? "Staff",
        service_names: lines?.map((l) => l.service_name) ?? [],
      };
    }) ?? [];

  return (
    <>
      <PageHeader
        title="Calendar"
        description="Day, week, and month views for your studio."
      />
      {appointments.length || error ? (
        <BookingCalendar
          appointments={appointments}
          studioId={studio.id}
          error={error?.message}
          basePath="/business/appointments"
        />
      ) : (
        <EmptyState
          title="No appointments scheduled"
          description="New bookings will appear on your calendar."
        />
      )}
    </>
  );
}
