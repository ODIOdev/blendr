import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";
import type { StudioMemberRole, UserRole } from "@/types/domain";
import { DASHBOARD_HOME } from "@/types/domain";

export type Profile = Tables<"profiles">;
export type StudioMember = Tables<"studio_members">;

export type SessionContext = {
  user: User;
  profile: Profile;
};

export class AuthError extends Error {
  status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export async function getSessionUser(): Promise<SessionContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) return null;

  return { user, profile };
}

export async function requireUser(): Promise<SessionContext> {
  const session = await getSessionUser();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  return session;
}

export function isPlatformAdmin(profile: Profile): boolean {
  return profile.primary_role === "platform_admin";
}

export async function requireRole(
  roles: UserRole | UserRole[],
): Promise<SessionContext> {
  const session = await requireUser();
  const allowed = Array.isArray(roles) ? roles : [roles];

  if (isPlatformAdmin(session.profile)) {
    return session;
  }

  if (!allowed.includes(session.profile.primary_role)) {
    throw new AuthError("Insufficient permissions", 403);
  }

  return session;
}

export async function requireStudioMember(
  studioId: string,
  roles?: StudioMemberRole[],
): Promise<SessionContext & { membership: StudioMember }> {
  const session = await requireUser();

  if (isPlatformAdmin(session.profile)) {
    return {
      ...session,
      membership: {
        id: "00000000-0000-0000-0000-000000000000",
        studio_id: studioId,
        user_id: session.user.id,
        role: "owner",
        status: "active",
        title: null,
        is_bookable: false,
        joined_at: new Date().toISOString(),
        created_by: session.user.id,
        deleted_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    };
  }

  const supabase = await createClient();
  const { data: membership, error } = await supabase
    .from("studio_members")
    .select("*")
    .eq("studio_id", studioId)
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !membership) {
    throw new AuthError("Studio access required", 403);
  }

  if (roles && !roles.includes(membership.role)) {
    throw new AuthError("Studio role insufficient", 403);
  }

  return { ...session, membership };
}

export function dashboardForRole(role: UserRole): string {
  return DASHBOARD_HOME[role];
}

export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${String(value)}`);
}
