# Security

## Principles

- Server-side authorization for every mutation
- Zod validation on inputs
- RLS on private tables; service role never in browser
- Stripe webhook signature verification + event ID dedupe
- Idempotency keys for payments and holds
- Rate limiting on sensitive APIs (`src/lib/security/rate-limit.ts`)
- Security headers + CSP (`next.config.ts`)
- Audit logging tables for sensitive ops
- Upload MIME/size checks for Storage buckets
- Error logs must not include card data

## Headers

`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`

## Secrets

Only `NEXT_PUBLIC_*` keys ship to the client. Service role, Stripe secret, webhook secrets, Twilio, Resend, Cron secret stay server-side.

## PWA

Service worker caches shell assets only. `/api/*` and `/payments/*` are never cached. Offline fallback: `/offline.html`.
