import { createHash } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/types/database";

/** Persist Stripe webhook event IDs; returns false if already processed. */
export async function claimWebhookEvent(params: {
  provider?: string;
  eventId: string;
  eventType: string;
  payload: Json;
}): Promise<boolean> {
  const admin = createAdminClient();
  const { error } = await admin.from("webhook_events").insert({
    provider: params.provider ?? "stripe",
    event_id: params.eventId,
    event_type: params.eventType,
    payload: params.payload,
    processed_at: new Date().toISOString(),
  });

  if (error) {
    // Unique violation = duplicate
    if (error.code === "23505") return false;
    throw new Error(`Failed to store webhook event: ${error.message}`);
  }
  return true;
}

export function hashIdempotencyPayload(payload: unknown): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export async function withRequestIdempotency<T>(params: {
  key: string;
  scope: string;
  payload: unknown;
  run: () => Promise<T>;
}): Promise<T> {
  const admin = createAdminClient();
  const requestHash = hashIdempotencyPayload(params.payload);
  const storageKey = `${params.scope}:${params.key}`;

  const { data: existing } = await admin
    .from("idempotency_keys")
    .select("*")
    .eq("key", storageKey)
    .maybeSingle();

  if (existing) {
    if (existing.request_hash && existing.request_hash !== requestHash) {
      throw new Error("Idempotency key reused with a different payload");
    }
    return existing.response as T;
  }

  const { error: insertError } = await admin.from("idempotency_keys").insert({
    key: storageKey,
    scope: params.scope,
    request_hash: requestHash,
    response: {},
    expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  });

  if (insertError?.code === "23505") {
    const { data: again } = await admin
      .from("idempotency_keys")
      .select("*")
      .eq("key", storageKey)
      .single();
    return (again?.response ?? {}) as T;
  }

  if (insertError) {
    throw new Error(insertError.message);
  }

  const result = await params.run();
  await admin
    .from("idempotency_keys")
    .update({ response: result as Json })
    .eq("key", storageKey);

  return result;
}

/** Log payment errors without card data. */
export function logPaymentError(
  context: string,
  err: unknown,
  meta?: Record<string, string | number | null | undefined>,
) {
  const message = err instanceof Error ? err.message : String(err);
  console.error("[payments]", context, message, meta ?? {});
}
