import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { getStaffStudio } from "@/features/studios/queries";
import { createClient } from "@/lib/supabase/server";
import {
  BookingCalendar,
  type CalendarAppointment,
} from "@/features/bookings/calendar";
import { signOut } from "@/features/auth/actions";
import { rel } from "@/lib/supabase/rel";

export default async function StaffDashboardPage() {
  const { user } = await requireUser();
  const context = await getStaffStudio();
  if (!context) redirect("/onboarding");

  const { studio } = context;
  const supabase = await createClient();

  const { data: staffProfile } = await supabase
    .from("staff_profiles")
    .select("id")
    .eq("studio_id", studio.id)
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .maybeSingle();

  const { data: rows, error } = staffProfile
    ? await supabase
        .from("appointments")
        .select(
          "id, studio_id, starts_at, ends_at, status, total_cents, currency, client_profiles(full_name), staff_profiles(display_name), appointment_services(service_name)",
        )
        .eq("studio_id", studio.id)
        .eq("staff_profile_id", staffProfile.id)
        .is("deleted_at", null)
        .order("starts_at", { ascending: true })
        .limit(500)
    : { data: [], error: null };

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
        staff_name: staff?.display_name ?? "You",
        service_names: lines?.map((l) => l.service_name) ?? [],
      };
    }) ?? [];

  return (
    <>
      <PageHeader
        title="My schedule"
        description="Assigned appointments"
        actions={
          <form action={signOut}>
            <Button type="submit" variant="ghost">
              Sign out
            </Button>
          </form>
        }
      />
      <BookingCalendar
        appointments={appointments}
        studioId={studio.id}
        error={error?.message}
        basePath="/staff"
      />
    </>
  );
}
