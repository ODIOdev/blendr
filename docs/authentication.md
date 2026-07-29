# Authentication

## Providers

Configured in Supabase Auth:

- Google OAuth
- Apple OAuth
- Email / password
- Password reset
- Optional magic links

Callback: `${NEXT_PUBLIC_APP_URL}/auth/callback`

## App routes

- `/welcome` — branded entry
- `/auth`, `/auth/sign-in`, `/auth/sign-up`
- `/auth/forgot-password`, `/auth/reset-password`
- `/auth/callback`

## Server helpers (`src/lib/auth`)

| Helper | Purpose |
|--------|---------|
| `requireUser` | Authenticated session + profile |
| `requireRole` | Primary profile role gate |
| `requireStudioMember` | Active studio membership |
| `requireStudioPermission` | Membership + permission matrix |
| `requirePlatformAdmin` | Platform operators |
| `canManageAppointment` | Studio member, assigned staff, or owning client |
| `canManageStaff` / `canManagePayments` / `canViewClient` | Capability checks |

Never trust a role string from the browser. Always resolve via session + DB.

## Role naming

- **Profile `primary_role`**: `client`, `business_owner`, `studio_admin`, `staff`, `platform_admin`
- **Studio membership `role`**: `owner`, `admin`, `staff`, `receptionist`

A business owner typically has `primary_role = business_owner` and membership `role = owner`.
