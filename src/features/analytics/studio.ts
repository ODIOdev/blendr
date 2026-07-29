import { createAdminClient } from "@/lib/supabase/admin";
import { startOfWeek, endOfWeek, subDays } from "date-fns";

export type StudioAnalytics = {
  grossRevenueCents: number;
  netRevenueCents: number;
  tipsCents: number;
  refundsCents: number;
  averageAppointmentValueCents: number;
  completedAppointments: number;
  cancelledAppointments: number;
  noShows: number;
  newClients: number;
  returningClients: number;
  staffUtilizationPct: number;
  revenueByService: { name: string; cents: number }[];
  revenueByStaff: { name: string; cents: number }[];
  currency: string;
};

export async function getStudioAnalytics(
  studioId: string,
  currency = "usd",
): Promise<StudioAnalytics> {
  const admin = createAdminClient();
  const from = subDays(new Date(), 30).toISOString();
  const weekStart = startOfWeek(new Date()).toISOString();
  const weekEnd = endOfWeek(new Date()).toISOString();

  const [
    { data: txns },
    { data: tips },
    { data: refunds },
    { data: appointments },
    { data: staff },
    { data: clients },
  ] = await Promise.all([
    admin
      .from("transactions")
      .select("amount_cents, application_fee_cents, net_cents, status, appointment_id")
      .eq("studio_id", studioId)
      .gte("processed_at", from),
    admin
      .from("tips")
      .select("amount_cents")
      .eq("studio_id", studioId)
      .eq("status", "succeeded")
      .gte("created_at", from),
    admin
      .from("refunds")
      .select("amount_cents")
      .eq("studio_id", studioId)
      .eq("status", "succeeded")
      .gte("created_at", from),
    admin
      .from("appointments")
      .select(
        "id, status, total_cents, client_profile_id, staff_profile_id, appointment_services(service_name, line_total_cents), staff_profiles(display_name)",
      )
      .eq("studio_id", studioId)
      .gte("starts_at", from)
      .is("deleted_at", null),
    admin
      .from("staff_profiles")
      .select("id")
      .eq("studio_id", studioId)
      .is("deleted_at", null),
    admin
      .from("studio_clients")
      .select("client_profile_id, created_at")
      .eq("studio_id", studioId)
      .gte("created_at", from),
  ]);

  const succeeded = (txns ?? []).filter((t) =>
    ["succeeded", "partially_refunded"].includes(t.status),
  );
  const grossRevenueCents = succeeded.reduce((s, t) => s + t.amount_cents, 0);
  const netRevenueCents = succeeded.reduce((s, t) => s + t.net_cents, 0);
  const tipsCents = (tips ?? []).reduce((s, t) => s + t.amount_cents, 0);
  const refundsCents = (refunds ?? []).reduce((s, t) => s + t.amount_cents, 0);

  const completed = (appointments ?? []).filter((a) => a.status === "completed");
  const cancelled = (appointments ?? []).filter((a) =>
    ["cancelled_by_client", "cancelled_by_business"].includes(a.status),
  );
  const noShows = (appointments ?? []).filter((a) => a.status === "no_show");

  const averageAppointmentValueCents =
    completed.length > 0
      ? Math.round(
          completed.reduce((s, a) => s + (a.total_cents ?? 0), 0) /
            completed.length,
        )
      : 0;

  const clientIds = new Set(
    (appointments ?? [])
      .map((a) => a.client_profile_id)
      .filter(Boolean) as string[],
  );
  const newClients = clients?.length ?? 0;
  const returningClients = Math.max(0, clientIds.size - newClients);

  const weekAppts = (appointments ?? []).filter(
    (a) => a.status === "completed" || a.status === "confirmed",
  );
  // Rough utilization: completed+confirmed this calendar week vs staff * 40 slots
  const staffCount = Math.max(1, staff?.length ?? 1);
  const staffUtilizationPct = Math.min(
    100,
    Math.round((weekAppts.length / (staffCount * 40)) * 100),
  );

  const byService = new Map<string, number>();
  const byStaff = new Map<string, number>();
  for (const appt of completed) {
    const lines = Array.isArray(appt.appointment_services)
      ? appt.appointment_services
      : [];
    for (const line of lines as {
      service_name: string;
      line_total_cents: number;
    }[]) {
      byService.set(
        line.service_name,
        (byService.get(line.service_name) ?? 0) + line.line_total_cents,
      );
    }
    const staffName =
      appt.staff_profiles &&
      typeof appt.staff_profiles === "object" &&
      !Array.isArray(appt.staff_profiles)
        ? (appt.staff_profiles as { display_name: string }).display_name
        : "Unassigned";
    byStaff.set(
      staffName,
      (byStaff.get(staffName) ?? 0) + (appt.total_cents ?? 0),
    );
  }

  void weekStart;
  void weekEnd;

  return {
    grossRevenueCents,
    netRevenueCents,
    tipsCents,
    refundsCents,
    averageAppointmentValueCents,
    completedAppointments: completed.length,
    cancelledAppointments: cancelled.length,
    noShows: noShows.length,
    newClients,
    returningClients,
    staffUtilizationPct,
    revenueByService: [...byService.entries()]
      .map(([name, cents]) => ({ name, cents }))
      .sort((a, b) => b.cents - a.cents)
      .slice(0, 8),
    revenueByStaff: [...byStaff.entries()]
      .map(([name, cents]) => ({ name, cents }))
      .sort((a, b) => b.cents - a.cents)
      .slice(0, 8),
    currency,
  };
}
