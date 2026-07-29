# Blendr Database Migrations

Complete Supabase PostgreSQL backend for Blendr.

## Migration order

| File | Purpose |
|------|---------|
| `20260725210000_enums_auth_business.sql` | Extensions, enums, helpers, authorization, business tables |
| `20260725210100_staff_services_clients.sql` | Staff, services, clients |
| `20260725210200_booking_payments.sql` | Appointments (with anti-overlap), payments |
| `20260725210300_comms_marketing_system.sql` | Messaging, reviews, marketing, subscriptions, files, system |
| `20260725210400_functions.sql` | Availability, totals, holds, revenue, auth trigger, membership helpers |
| `20260725210500_rls.sql` | Row Level Security policies |
| `20260725210600_storage.sql` | Storage buckets + policies |
| `20260725210700_compat_views.sql` | Temporary MVP compatibility views |
| `20260725210800_onboarding_progress.sql` | Resumeable onboarding drafts + staff invite lookup |
| `20260725210900_booking_hold_helpers.sql` | `release_booking_hold`, `confirm_appointment_payment` |

Apply with:

```bash
npx supabase db reset   # local: migrations + seed
# or
npx supabase db push    # linked remote project
```

## Core booking guarantees

- Appointments store **UTC** `starts_at` / `ends_at` plus studio `timezone`.
- **Buffers** are stored per appointment and baked into generated `occupied_range`.
- **Double booking** is blocked by a GiST `EXCLUDE` constraint on `(staff_profile_id, occupied_range)` for non-cancelled statuses.
- **Price snapshots** live on `appointment_services` / `appointment_service_addons` (`service_name`, `unit_price_cents`, `duration_minutes`).
- Totals are calculated with `calculate_appointment_totals` / `apply_appointment_totals` (server-side).
- Atomic holds use `reserve_appointment_time`; unpaid holds expire via `mark_expired_booking_holds` (cron / service role).

## Required functions

1. `check_appointment_availability`
2. `calculate_appointment_totals` (+ `apply_appointment_totals`)
3. `reserve_appointment_time`
4. `mark_expired_booking_holds`
5. `calculate_staff_availability`
6. `calculate_studio_revenue_summary`
7. `set_updated_at` (trigger helper)
8. `handle_new_user` (auth.users → profiles)
9. `is_studio_member`
10. `has_studio_role`

Also: `is_platform_admin`, `owns_client_profile`.

## Service-role-only operations

These tables intentionally have **no authenticated write policies** (or select-only). Use the Supabase **service role** key from server routes / webhooks / cron:

| Table | Reason |
|-------|--------|
| `payment_intents` | Stripe Checkout + webhook authority |
| `transactions` | Webhook ledger |
| `connected_accounts` | Connect account sync |
| `payment_customers` | Stripe Customer sync |
| `refunds` / `payouts` | Stripe money movement |
| `webhook_events` | Idempotent provider event store |
| `idempotency_keys` | Server action dedupe |
| `email_logs` / `sms_logs` | Provider delivery logs |
| `studio_subscriptions` writes | Billing webhooks |

`reserve_appointment_time`, `apply_appointment_totals`, and `mark_expired_booking_holds` are `SECURITY DEFINER` and should be invoked from trusted server code.

## Storage buckets

| Bucket | Public | Path convention |
|--------|--------|-----------------|
| `avatars` | yes | `{user_id}/...` |
| `studio-images` | yes | `{studio_id}/...` |
| `portfolios` | yes | `{studio_id}/...` |
| `message-attachments` | no | `{conversation_id}/...` |
| `verification-documents` | no | `{user_id}/...` |

## Seed demo accounts

Password for all: `BlendrDemo!23`

| Email | Role |
|-------|------|
| `owner@blendr.demo` | business_owner (Cole Cuts) |
| `staff@blendr.demo` | staff |
| `client@blendr.demo` | client |
| `admin@blendr.demo` | platform_admin |

Public booking slug: `/book/cole-cuts`

## TypeScript types

Generated (hand-maintained mirror of schema):

- [`src/types/database.ts`](../src/types/database.ts)
- Domain enums: [`src/types/domain.ts`](../src/types/domain.ts)

Compatibility views (temporary bridge for MVP UI modules):

- `platform_settings` → `platform_fees`
- `stripe_connect_accounts` → `connected_accounts`
- `payments` → `payment_intents`
- `clients` → `studio_clients` + `client_profiles`

After linking a project you can regenerate with:

```bash
npm run db:types
```

## RLS summary

- Clients: own profile/client data; public published studio/service/staff; own appointments/payments/messages/reviews.
- Owners/admins: studio-scoped manage via `has_studio_role`.
- Staff: studio membership + assigned appointment visibility.
- Platform admins: `is_platform_admin()` bypass for ops; prefer service role for privileged mutations.
- Anon/public: published catalog only; no private customer/payment/message access.
