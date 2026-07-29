import { z } from "zod";
import {
  jsonError,
  jsonOk,
  readJsonBody,
  requireApiStudioMember,
} from "@/lib/stripe/api";
import { createFeeCharge } from "@/lib/stripe/payments";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  calculateCancellationFeeCents,
  calculateNoShowFeeCents,
} from "@/lib/stripe/pricing";
import { rel } from "@/lib/supabase/rel";

const schema = z.object({
  studio_id: z.string().uuid(),
  appointment_id: z.string().uuid(),
  kind: z.enum(["cancellation_fee", "no_show_fee"]),
  amount_cents: z.number().int().positive().optional(),
  idempotency_key: z.string().min(8),
});

export async function POST(request: Request) {
  const body = await readJsonBody<unknown>(request);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid body");
  }

  const auth = await requireApiStudioMember(parsed.data.studio_id, [
    "owner",
    "admin",
  ]);
  if ("error" in auth && auth.error) return auth.error;

  const admin = createAdminClient();
  const { data: appt } = await admin
    .from("appointments")
    .select(
      "id, studio_id, total_cents, currency, starts_at, client_profiles(email, user_id, id)",
    )
    .eq("id", parsed.data.appointment_id)
    .eq("studio_id", parsed.data.studio_id)
    .maybeSingle();

  if (!appt) return jsonError("Appointment not found", 404);

  const client = rel<{
    email: string | null;
    user_id: string | null;
    id: string;
  } | null>(appt.client_profiles);

  let amountCents = parsed.data.amount_cents ?? 0;
  if (!amountCents) {
    amountCents =
      parsed.data.kind === "cancellation_fee"
        ? await calculateCancellationFeeCents({
            studioId: appt.studio_id,
            totalCents: appt.total_cents ?? 0,
            startsAt: appt.starts_at,
          })
        : await calculateNoShowFeeCents({
            studioId: appt.studio_id,
            totalCents: appt.total_cents ?? 0,
          });
  }

  if (amountCents < 50) {
    return jsonError("Fee amount too small to charge");
  }

  if (!client?.email) {
    return jsonError("Client email required to charge fee");
  }

  try {
    const result = await createFeeCharge({
      studioId: appt.studio_id,
      appointmentId: appt.id,
      amountCents,
      currency: appt.currency,
      kind: parsed.data.kind,
      customerEmail: client.email,
      profileId: client.user_id,
      clientProfileId: client.id,
      idempotencyKey: parsed.data.idempotency_key,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Fee charge failed",
      500,
    );
  }
}
