import { z } from "zod";
import {
  jsonError,
  jsonOk,
  readJsonBody,
  requireApiUser,
} from "@/lib/stripe/api";
import { createTipPayment } from "@/lib/stripe/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import { rel } from "@/lib/supabase/rel";

const schema = z.object({
  appointment_id: z.string().uuid(),
  /** Preset percent or custom cents. percent takes precedence when set. */
  tip_percent: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(25)]).optional(),
  amount_cents: z.number().int().min(0).optional(),
  no_tip: z.boolean().optional(),
  idempotency_key: z.string().min(8),
});

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!user) return jsonError("Unauthorized", 401);

  const body = await readJsonBody<unknown>(request);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid body");
  }

  if (parsed.data.no_tip) {
    return jsonOk({ skipped: true, amountCents: 0 });
  }

  const admin = createAdminClient();
  const { data: appt } = await admin
    .from("appointments")
    .select(
      "id, studio_id, total_cents, currency, staff_profile_id, client_profiles(user_id, email)",
    )
    .eq("id", parsed.data.appointment_id)
    .maybeSingle();

  if (!appt) return jsonError("Appointment not found", 404);

  const client = rel<{
    user_id: string | null;
    email: string | null;
  } | null>(appt.client_profiles);

  if (client?.user_id && client.user_id !== user.id) {
    return jsonError("You can only tip your own appointments", 403);
  }

  let amountCents = parsed.data.amount_cents ?? 0;
  if (parsed.data.tip_percent) {
    amountCents = Math.round(
      ((appt.total_cents ?? 0) * parsed.data.tip_percent) / 100,
    );
  }

  if (amountCents < 100) {
    return jsonError("Tip must be at least $1.00");
  }

  try {
    const result = await createTipPayment({
      studioId: appt.studio_id,
      appointmentId: appt.id,
      amountCents,
      currency: appt.currency,
      customerEmail: client?.email ?? user.email,
      profileId: user.id,
      staffProfileId: appt.staff_profile_id,
      idempotencyKey: parsed.data.idempotency_key,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Tip failed", 500);
  }
}
