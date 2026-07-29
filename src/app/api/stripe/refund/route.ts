import { z } from "zod";
import {
  jsonError,
  jsonOk,
  readJsonBody,
  requireApiStudioMember,
} from "@/lib/stripe/api";
import { createRefund } from "@/lib/stripe/payments";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({
  studio_id: z.string().uuid(),
  payment_intent_id: z.string().uuid(),
  amount_cents: z.number().int().positive().optional(),
  reason: z.string().max(500).optional(),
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
  const { data: payment } = await admin
    .from("payment_intents")
    .select("id, studio_id")
    .eq("id", parsed.data.payment_intent_id)
    .eq("studio_id", parsed.data.studio_id)
    .maybeSingle();

  if (!payment) return jsonError("Payment not found", 404);

  try {
    const result = await createRefund({
      paymentIntentRowId: payment.id,
      amountCents: parsed.data.amount_cents,
      reason: parsed.data.reason,
      idempotencyKey: parsed.data.idempotency_key,
      createdBy: auth.user!.id,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Refund failed", 500);
  }
}
