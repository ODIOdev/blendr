import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  AuthError,
  isPlatformAdmin,
  requireStudioMember,
  requireUser,
  type Profile,
  type SessionContext,
  type StudioMember,
} from "@/lib/auth/session";
import {
  roleHasPermission,
  type StudioPermission,
} from "@/lib/auth/permission-matrix";

export type { StudioPermission } from "@/lib/auth/permission-matrix";
export {
  permissionsForRole,
  roleHasPermission,
} from "@/lib/auth/permission-matrix";

export async function requirePlatformAdmin(): Promise<SessionContext> {
  const session = await requireUser();
  if (!isPlatformAdmin(session.profile)) {
    throw new AuthError("Platform admin required", 403);
  }
  return session;
}

export async function requireStudioPermission(
  studioId: string,
  permission: StudioPermission,
): Promise<SessionContext & { membership: StudioMember }> {
  const session = await requireStudioMember(studioId);
  if (isPlatformAdmin(session.profile)) return session;

  if (!roleHasPermission(session.membership.role, permission)) {
    throw new AuthError(`Missing studio permission: ${permission}`, 403);
  }
  return session;
}

export async function canManageAppointment(params: {
  appointmentId: string;
  userId: string;
  profile: Profile;
}): Promise<boolean> {
  if (isPlatformAdmin(params.profile)) return true;

  const admin = createAdminClient();
  const { data: appt } = await admin
    .from("appointments")
    .select("id, studio_id, staff_profile_id, client_profile_id")
    .eq("id", params.appointmentId)
    .maybeSingle();
  if (!appt) return false;

  const { data: membership } = await admin
    .from("studio_members")
    .select("role, status")
    .eq("studio_id", appt.studio_id)
    .eq("user_id", params.userId)
    .eq("status", "active")
    .is("deleted_at", null)
    .maybeSingle();

  if (membership && roleHasPermission(membership.role, "manage_appointments")) {
    return true;
  }

  if (appt.staff_profile_id) {
    const { data: staff } = await admin
      .from("staff_profiles")
      .select("user_id")
      .eq("id", appt.staff_profile_id)
      .maybeSingle();
    if (staff?.user_id === params.userId) return true;
  }

  if (appt.client_profile_id) {
    const { data: client } = await admin
      .from("client_profiles")
      .select("user_id")
      .eq("id", appt.client_profile_id)
      .maybeSingle();
    if (client?.user_id === params.userId) return true;
  }

  return false;
}

export async function canManageStaff(params: {
  studioId: string;
  userId: string;
  profile: Profile;
}): Promise<boolean> {
  if (isPlatformAdmin(params.profile)) return true;
  try {
    await requireStudioPermission(params.studioId, "manage_staff");
    return true;
  } catch {
    return false;
  }
}

export async function canManagePayments(params: {
  studioId: string;
  userId: string;
  profile: Profile;
}): Promise<boolean> {
  if (isPlatformAdmin(params.profile)) return true;
  try {
    await requireStudioPermission(params.studioId, "manage_payments");
    return true;
  } catch {
    return false;
  }
}

export async function canViewClient(params: {
  studioId: string;
  clientProfileId: string;
  userId: string;
  profile: Profile;
}): Promise<boolean> {
  if (isPlatformAdmin(params.profile)) return true;

  const supabase = await createClient();
  const { data: own } = await supabase
    .from("client_profiles")
    .select("id")
    .eq("id", params.clientProfileId)
    .eq("user_id", params.userId)
    .maybeSingle();
  if (own) return true;

  try {
    await requireStudioPermission(params.studioId, "view_clients");
    return true;
  } catch {
    return false;
  }
}
