export {
  getSessionUser,
  requireUser,
  requireRole,
  requireStudioMember,
  isPlatformAdmin,
  dashboardForRole,
  AuthError,
  type SessionContext,
  type Profile,
  type StudioMember,
} from "./session";

export {
  requirePlatformAdmin,
  requireStudioPermission,
  canManageAppointment,
  canManageStaff,
  canManagePayments,
  canViewClient,
  roleHasPermission,
  permissionsForRole,
  type StudioPermission,
} from "./permissions";
