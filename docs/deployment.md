# Deployment

## Prerequisites

1. Supabase project (Auth providers: Google, Apple)
2. Stripe account (Connect enabled) + webhook endpoint
3. Resend + Twilio (optional for launch)
4. Vercel project linked to the repo

## Steps

1. Copy `.env.example` → Vercel env + local `.env.local`
2. Apply migrations: `supabase db push` (or CI migration pipeline)
3. Seed demo data if needed: `supabase/seed.sql`
4. Point Stripe webhook to `https://<domain>/api/stripe/webhook`
5. Set `CRON_SECRET`; Vercel cron hits `/api/cron/expire-holds` every 5 minutes (`vercel.json`)
6. Deploy: `vercel --prod` or Git integration

## Post-deploy checks

- OAuth callback URL matches `/auth/callback`
- Connect return/refresh URLs work for `/business/payments`
- Webhook signature verifies in live mode
- PWA manifest loads; SW registers on HTTPS

## Environments

| Env | Notes |
|-----|-------|
| Local | `npm run dev`, Stripe test keys |
| Preview | Vercel preview URLs; separate webhook optional |
| Production | Live Stripe + enforced `CRON_SECRET` |
