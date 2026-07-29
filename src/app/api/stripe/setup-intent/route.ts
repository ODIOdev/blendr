import { z } from "zod";
import {
  jsonError,
  jsonOk,
  readJsonBody,
  requireApiUser,
} from "@/lib/stripe/api";
import { createSetupIntentForCustomer } from "@/lib/stripe/payments";

const schema = z.object({
  idempotency_key: z.string().min(8),
  email: z.string().email().optional(),
  name: z.string().optional(),
});

export async function POST(request: Request) {
  const user = await requireApiUser();
  if (!user) return jsonError("Unauthorized", 401);

  const body = await readJsonBody<unknown>(request);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid body");
  }

  try {
    const result = await createSetupIntentForCustomer({
      email: parsed.data.email ?? user.email ?? "",
      profileId: user.id,
      name: parsed.data.name,
      idempotencyKey: parsed.data.idempotency_key,
    });
    return jsonOk(result);
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Setup intent failed",
      500,
    );
  }
}
