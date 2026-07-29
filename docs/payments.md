# Payments

Blendr uses **Stripe Connect Express** with destination charges.

## Model

1. Each studio onboards a Connect Express account.
2. Clients pay Blendr (platform Stripe account).
3. Application fee stays with Blendr (`STRIPE_PLATFORM_FEE_BPS`).
4. Remainder routes to the connected studio account.
5. Tips follow `studio_settings.tips_to` (`studio` | `staff`).

## APIs

- `POST /api/stripe/connect/account`
- `POST /api/stripe/connect/account-link`
- `GET /api/stripe/connect/status`
- `POST /api/stripe/payment-intent`
- `POST /api/stripe/setup-intent`
- `POST /api/stripe/refund`
- `POST /api/stripe/tip`
- `POST /api/stripe/fee-charge`
- `POST /api/stripe/subscription/checkout`
- `POST /api/stripe/subscription/portal`
- `POST /api/stripe/webhook`

## Webhooks (authoritative)

`account.updated`, `payment_intent.*`, `charge.refunded`, `charge.dispute.created`, `checkout.session.completed`, `customer.subscription.*`, `invoice.*`, `payout.paid`, `payout.failed`

Rules:

- Verify signatures
- Persist `webhook_events.event_id`
- Reject duplicates
- Never mark paid from client redirects alone
- Store money as integer cents
- Idempotency keys on money mutations
