import { z } from "zod";
import {
  jsonError,
  jsonOk,
  readJsonBody,
  requireApiStudioMember,
} from "@/lib/stripe/api";
import { createSubscriptionCheckout } from "@/lib/stripe/payments";

const schema = z.object({
  studio_id: z.string().uuid(),
  plan_code: z.enum(["starter", "growth", "scale"]),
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

  try {
    const result = await createSubscriptionCheckout({
      studioId: parsed.data.studio_id,
      planCode: parsed.data.plan_code,
      customerEmail: auth.user!.email ?? "owner@blendr.app",
      profileId: auth.user!.id,
      idempotencyKey: parsed.data.idempotency_key,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Subscription checkout failed",
      500,
    );
  }
}
