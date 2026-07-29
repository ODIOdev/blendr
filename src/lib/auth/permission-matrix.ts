import type { StudioMemberRole } from "@/types/domain";

export type StudioPermission =
  | "manage_appointments"
  | "manage_staff"
  | "manage_payments"
  | "view_clients"
  | "manage_services"
  | "manage_settings";

const ROLE_PERMISSIONS: Record<StudioMemberRole, StudioPermission[]> = {
  owner: [
    "manage_appointments",
    "manage_staff",
    "manage_payments",
    "view_clients",
    "manage_services",
    "manage_settings",
  ],
  admin: [
    "manage_appointments",
    "manage_staff",
    "manage_payments",
    "view_clients",
    "manage_services",
    "manage_settings",
  ],
  receptionist: ["manage_appointments", "view_clients", "manage_services"],
  staff: ["manage_appointments", "view_clients"],
};

export function permissionsForRole(role: StudioMemberRole): StudioPermission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function roleHasPermission(
  role: StudioMemberRole,
  permission: StudioPermission,
): boolean {
  return permissionsForRole(role).includes(permission);
}
