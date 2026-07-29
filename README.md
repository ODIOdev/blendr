# Blendr

All In One Unisex OS — booking, payments, tipping, CRM, and studio operations for beauty and wellness professionals.

## Stack

- Next.js App Router + TypeScript (strict)
- Tailwind CSS + shadcn/ui
- Supabase Auth, Postgres (RLS), Storage
- Stripe Connect Express + Checkout / PaymentIntents
- TanStack Query, React Hook Form, Zod
- Resend + Twilio notifications
- PostHog + Sentry
- Installable PWA

## Database

See [docs/DATABASE.md](docs/DATABASE.md) for the full migration guide, RLS model, service-role-only tables, storage buckets, and demo seed accounts.

## Quick start

1. Copy env template:

```bash
cp .env.example .env.local
```

2. Fill Supabase and Stripe keys (never commit secrets).

3. Apply database migrations:

```bash
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
# or locally:
npx supabase db reset
```

4. Install and run:

```bash
npm install --legacy-peer-deps
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Auth providers

In Supabase → Authentication → Providers:

- Enable **Email**
- Enable **Google** OAuth
- Enable **Apple** OAuth

Redirect URL:

```
${NEXT_PUBLIC_APP_URL}/auth/callback
```

## Stripe

1. Create a Stripe account and enable **Connect** (Express).
2. Set `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`.
3. Create a webhook endpoint pointing to:

```
${NEXT_PUBLIC_APP_URL}/api/webhooks/stripe
```

Events to subscribe:

- `checkout.session.completed`
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `charge.refunded`
- `account.updated`

4. Set `STRIPE_WEBHOOK_SECRET` (and optional `STRIPE_CONNECT_WEBHOOK_SECRET`).
5. Default platform fee is `STRIPE_PLATFORM_FEE_BPS` (250 = 2.5%), overridable in `/admin`.

## Roles

`UserRole`:

- `client`
- `business_owner`
- `studio_admin`
- `staff`
- `platform_admin`

Promote a platform admin in SQL:

```sql
update public.profiles
set role = 'platform_admin', onboarding_completed = true
where email = 'you@example.com';
```

## Deploy (Vercel + ODIOdev)

1. Create GitHub repo under [ODIOdev](https://github.com/ODIOdev) (e.g. `blendr`).
2. Import the project in Vercel.
3. Add all env vars from `.env.example`.
4. Deploy. Point Stripe + Supabase redirect URLs to the production domain.

## Brand

- Full logo: `/public/brand/blendr-logo.png` (auth + marketing)
- Icon: `/public/brand/blendr-icon.png` (nav + PWA)
- Palette: deep navy `#061126`, navy `#102A66`, royal `#155EEF`, electric `#2563FF`, light `#F5F7FB`, accent `#E7FF00`

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run db:types   # generate types after linking Supabase
```
