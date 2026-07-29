# Booking engine

## Flow

1. Select studio → location → service (+ add-ons) → staff/any → date → slot
2. `createBookingHold` — 10 minute hold, idempotent
3. Server pricing (deposit / full / discounts / gift cards)
4. PaymentIntent or Checkout
5. Webhook confirms → `confirm_appointment_payment`
6. Notifications (email/SMS/in-app) fired without blocking confirmation

## Availability inputs

Studio timezone, hours, staff hours/breaks, blocked time, existing appointments, duration, buffers, lead time, booking horizon, staff-service and location assignments, 15-minute slot grid.

## Server / SQL helpers

- Availability queries in `src/features/bookings/availability.ts`
- RPCs / functions in `supabase/migrations/*_functions.sql` and hold helpers
- Lifecycle actions in `src/features/bookings/actions.ts`
- Cron: `POST /api/cron/expire-holds` (protected by `CRON_SECRET`)

## Hard rules

- Never trust browser availability or totals
- Prevent double-booking with DB constraints + holds
- Use UTC storage; display in studio timezone
