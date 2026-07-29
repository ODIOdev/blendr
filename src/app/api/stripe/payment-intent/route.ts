import { z } from "zod";
import {
  jsonError,
  jsonOk,
  readJsonBody,
  requireApiUser,
} from "@/lib/stripe/api";
import { createAppointmentPaymentIntent } from "@/lib/stripe/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { rel } from "@/lib/supabase/rel";
import { enforceRateLimit } from "@/lib/security/http";

const schema = z.object({
  studio_id: z.string().uuid(),
  appointment_id: z.string().uuid(),
  idempotency_key: z.string().min(8),
  discount_code: z.string().optional(),
  gift_card_code: z.string().optional(),
  tip_cents: z.number().int().min(0).optional(),
  collect_balance: z.boolean().optional(),
  kind: z.enum(["booking", "deposit", "balance"]).optional(),
});

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, "stripe-payment-intent", 20);
  if (limited) return limited;

  const user = await requireApiUser();
  const body = await readJsonBody<unknown>(request);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid body");
  }

  const admin = createAdminClient();
  const { data: appt } = await admin
    .from("appointments")
    .select(
      "*, appointment_services(service_name, unit_price_cents, quantity, duration_minutes), client_profiles(id, email, full_name, user_id)",
    )
    .eq("id", parsed.data.appointment_id)
    .eq("studio_id", parsed.data.studio_id)
    .maybeSingle();

  if (!appt) return jsonError("Appointment not found", 404);

  const lines =
    rel<
      {
        service_name: string;
        unit_price_cents: number;
        quantity: number;
        duration_minutes: number;
      }[] | null
    >(appt.appointment_services) ?? [];

  const client = rel<{
    id: string;
    email: string | null;
    full_name: string;
    user_id: string | null;
  } | null>(appt.client_profiles);

  if (
    user &&
    client?.user_id &&
    client.user_id !== user.id
  ) {
    // Studio members can also create payment intents
    const { data: membership } = await admin
      .from("studio_members")
      .select("id")
      .eq("studio_id", parsed.data.studio_id)
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();
    if (!membership) return jsonError("Forbidden", 403);
  }

  try {
    const result = await createAppointmentPaymentIntent({
      studioId: parsed.data.studio_id,
      appointmentId: appt.id,
      customerEmail: client?.email ?? user?.email ?? "client@blendr.app",
      customerName: client?.full_name,
      profileId: user?.id,
      clientProfileId: client?.id,
      idempotencyKey: parsed.data.idempotency_key,
      pricing: {
        studioId: parsed.data.studio_id,
        lines: lines.map((l) => ({
          name: l.service_name,
          unitPriceCents: l.unit_price_cents,
          quantity: l.quantity,
          durationMinutes: l.duration_minutes,
        })),
        discountCode: parsed.data.discount_code,
        giftCardCode: parsed.data.gift_card_code,
        tipCents: parsed.data.tip_cents,
        collectBalance: parsed.data.collect_balance,
        amountPaidCents: appt.amount_paid_cents ?? 0,
        depositCents: appt.deposit_cents,
        kind: parsed.data.kind,
      },
    });

    return jsonOk(result);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Payment intent failed",
      500,
    );
  }
}
