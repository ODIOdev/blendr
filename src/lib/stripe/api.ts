import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { StudioMemberRole } from "@/types/domain";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export async function requireApiUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return user;
}

export async function requireApiStudioMember(
  studioId: string,
  roles?: StudioMemberRole[],
) {
  const user = await requireApiUser();
  if (!user) return { error: jsonError("Unauthorized", 401) };

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("primary_role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.primary_role === "platform_admin") {
    return { user, membership: null };
  }

  const { data: membership } = await admin
    .from("studio_members")
    .select("*")
    .eq("studio_id", studioId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .is("deleted_at", null)
    .maybeSingle();

  if (!membership) {
    return { error: jsonError("Studio access required", 403) };
  }

  if (roles && !roles.includes(membership.role)) {
    return { error: jsonError("Insufficient studio role", 403) };
  }

  return { user, membership };
}

export async function readJsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}
