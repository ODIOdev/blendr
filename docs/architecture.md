# Blendr architecture

Blendr is a multi-role SaaS for beauty and wellness studios: clients book; studios and staff operate the business; platform admins govern the marketplace.

## Runtime shape

- **Next.js App Router** (server components by default)
- **Supabase** — Postgres, Auth, Storage, Realtime, RLS
- **Stripe Connect Express** — destination charges + application fees
- **Resend / Twilio** — email / SMS (non-blocking from critical paths)
- **PostHog / Sentry** — product analytics / error monitoring
- **Vercel** — hosting + cron (`/api/cron/expire-holds`)

## Layers

```
app/            Routes (marketing, auth, onboarding, client, business, staff, admin, api)
features/       Domain modules (bookings, payments, messaging, reviews, …)
components/     UI + layout primitives
lib/            Infra (supabase, stripe, auth, money, security, env)
supabase/       Migrations, seed, RLS
```

## Trust boundaries

1. Browser never receives `SUPABASE_SERVICE_ROLE_KEY` or Stripe secrets.
2. Prices, deposits, fees, and availability are recalculated on the server.
3. Payment success is authoritative only via Stripe webhooks.
4. Roles come from server session + `studio_members`, never from client claims.
5. RLS protects table access; service role is server-only for webhooks/admin.

## Role routing

| Primary role     | Home        |
|------------------|-------------|
| client           | `/client`   |
| business_owner   | `/business` |
| studio_admin     | `/business` |
| staff            | `/staff`    |
| platform_admin   | `/admin`    |

Studio membership roles (`owner`, `admin`, `staff`, `receptionist`) gate studio permissions via `requireStudioPermission`.

## Key flows

- **Booking** — hold (10m) → PaymentIntent/Checkout → webhook `payment_intent.succeeded` → `confirm_appointment_payment`
- **Connect** — Express account → account link → `account.updated` webhook
- **Messaging** — `conversations` + Realtime inserts
- **Reviews** — one per completed appointment; studio may respond once
