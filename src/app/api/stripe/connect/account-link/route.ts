import {
  jsonError,
  jsonOk,
  readJsonBody,
  requireApiStudioMember,
} from "@/lib/stripe/api";
import {
  ensureConnectAccount,
  createConnectOnboardingLink,
} from "@/lib/stripe/connect";

export async function POST(request: Request) {
  const body = await readJsonBody<{ studio_id?: string }>(request);
  if (!body?.studio_id) return jsonError("studio_id required");

  const auth = await requireApiStudioMember(body.studio_id, ["owner", "admin"]);
  if ("error" in auth && auth.error) return auth.error;

  try {
    await ensureConnectAccount(
      body.studio_id,
      auth.user!.email ?? "owner@blendr.app",
    );
    const url = await createConnectOnboardingLink(body.studio_id);
    return jsonOk({ url });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Account link failed",
      500,
    );
  }
}
