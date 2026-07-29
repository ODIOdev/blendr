-- =============================================================================
-- Blendr Migration 003: Booking + Payments
-- =============================================================================

-- -----------------------------------------------------------------------------
-- BOOKING
-- -----------------------------------------------------------------------------

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  location_id uuid references public.studio_locations (id) on delete set null,
  client_profile_id uuid not null references public.client_profiles (id) on delete restrict,
  staff_profile_id uuid not null references public.staff_profiles (id) on delete restrict,
  status public.appointment_status not null default 'pending',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  buffer_before_minutes integer not null default 0 check (buffer_before_minutes >= 0),
  buffer_after_minutes integer not null default 0 check (buffer_after_minutes >= 0),
  -- Occupied range includes buffers (stored for exclusion constraint)
  occupied_range tstzrange generated always as (
    tstzrange(
      starts_at - make_interval(mins => buffer_before_minutes),
      ends_at + make_interval(mins => buffer_after_minutes),
      '[)'
    )
  ) stored,
  timezone text not null,
  currency text not null default 'usd',
  subtotal_cents integer not null default 0 check (subtotal_cents >= 0),
  discount_cents integer not null default 0 check (discount_cents >= 0),
  deposit_cents integer not null default 0 check (deposit_cents >= 0),
  tip_cents integer not null default 0 check (tip_cents >= 0),
  tax_cents integer not null default 0 check (tax_cents >= 0),
  total_cents integer not null default 0 check (total_cents >= 0),
  amount_paid_cents integer not null default 0 check (amount_paid_cents >= 0),
  hold_expires_at timestamptz,
  hold_status public.hold_status,
  notes_client text,
  notes_internal text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint appointments_time_order check (starts_at < ends_at),
  constraint appointments_currency_format check (currency ~ '^[a-z]{3}$'),
  constraint appointments_total_consistent check (
    total_cents = subtotal_cents - discount_cents + tip_cents + tax_cents
  )
);

-- Prevent double-booking for active appointments (includes buffer windows)
alter table public.appointments
  add constraint appointments_no_staff_overlap
  exclude using gist (
    staff_profile_id with =,
    occupied_range with &&
  )
  where (
    deleted_at is null
    and status not in (
      'cancelled_by_client',
      'cancelled_by_business',
      'no_show',
      'refunded'
    )
  );

create index appointments_studio_starts_idx
  on public.appointments (studio_id, starts_at)
  where deleted_at is null;

create index appointments_staff_starts_idx
  on public.appointments (staff_profile_id, starts_at)
  where deleted_at is null;

create index appointments_client_idx
  on public.appointments (client_profile_id, starts_at desc)
  where deleted_at is null;

create index appointments_status_idx
  on public.appointments (status)
  where deleted_at is null;

create index appointments_hold_expires_idx
  on public.appointments (hold_expires_at)
  where hold_status = 'active' and deleted_at is null;

create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

create table public.appointment_services (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  service_variant_id uuid references public.service_variants (id) on delete set null,
  -- Price / duration snapshots (immutable history)
  service_name text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null default 1 check (quantity > 0),
  line_total_cents integer not null check (line_total_cents >= 0),
  currency text not null default 'usd',
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint appointment_services_line_math check (
    line_total_cents = unit_price_cents * quantity
  )
);

create index appointment_services_appointment_id_idx
  on public.appointment_services (appointment_id);

create trigger appointment_services_set_updated_at
  before update on public.appointment_services
  for each row execute function public.set_updated_at();

create table public.appointment_service_addons (
  id uuid primary key default gen_random_uuid(),
  appointment_service_id uuid not null references public.appointment_services (id) on delete cascade,
  service_addon_id uuid references public.service_addons (id) on delete set null,
  addon_name text not null,
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  unit_price_cents integer not null check (unit_price_cents >= 0),
  quantity integer not null default 1 check (quantity > 0),
  line_total_cents integer not null check (line_total_cents >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  constraint appointment_service_addons_line_math check (
    line_total_cents = unit_price_cents * quantity
  )
);

create table public.appointment_status_history (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  from_status public.appointment_status,
  to_status public.appointment_status not null,
  changed_by uuid references public.profiles (id) on delete set null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index appointment_status_history_appt_idx
  on public.appointment_status_history (appointment_id, created_at desc);

create table public.appointment_reschedule_requests (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  requested_by uuid references public.profiles (id) on delete set null,
  proposed_starts_at timestamptz not null,
  proposed_ends_at timestamptz not null,
  proposed_staff_profile_id uuid references public.staff_profiles (id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  resolution_note text,
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint appointment_reschedule_time_order check (proposed_starts_at < proposed_ends_at)
);

create trigger appointment_reschedule_requests_set_updated_at
  before update on public.appointment_reschedule_requests
  for each row execute function public.set_updated_at();

create table public.appointment_cancellations (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null unique references public.appointments (id) on delete cascade,
  cancelled_by uuid references public.profiles (id) on delete set null,
  cancelled_by_role public.user_role,
  reason text,
  fee_cents integer not null default 0 check (fee_cents >= 0),
  fee_waived boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.waitlist_entries (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_profile_id uuid not null references public.client_profiles (id) on delete cascade,
  service_id uuid references public.services (id) on delete set null,
  staff_profile_id uuid references public.staff_profiles (id) on delete set null,
  preferred_starts_at timestamptz,
  preferred_ends_at timestamptz,
  notes text,
  status text not null default 'open'
    check (status in ('open', 'notified', 'booked', 'cancelled', 'expired')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index waitlist_entries_studio_status_idx
  on public.waitlist_entries (studio_id, status);

create trigger waitlist_entries_set_updated_at
  before update on public.waitlist_entries
  for each row execute function public.set_updated_at();

create table public.recurring_booking_rules (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_profile_id uuid not null references public.client_profiles (id) on delete cascade,
  staff_profile_id uuid not null references public.staff_profiles (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  rrule text not null,
  starts_on date not null,
  ends_on date,
  timezone text not null,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint recurring_booking_date_order check (
    ends_on is null or ends_on >= starts_on
  )
);

create trigger recurring_booking_rules_set_updated_at
  before update on public.recurring_booking_rules
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- PAYMENTS
-- -----------------------------------------------------------------------------

create table public.payment_customers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete set null,
  client_profile_id uuid references public.client_profiles (id) on delete set null,
  stripe_customer_id text not null unique,
  email text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger payment_customers_set_updated_at
  before update on public.payment_customers
  for each row execute function public.set_updated_at();

create table public.connected_accounts (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null unique references public.studios (id) on delete cascade,
  stripe_account_id text not null unique,
  status public.connect_account_status not null default 'pending',
  charges_enabled boolean not null default false,
  payouts_enabled boolean not null default false,
  details_submitted boolean not null default false,
  default_currency text not null default 'usd',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger connected_accounts_set_updated_at
  before update on public.connected_accounts
  for each row execute function public.set_updated_at();

create table public.platform_fees (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'default',
  application_fee_bps integer not null default 250
    check (application_fee_bps between 0 and 10000),
  tip_application_fee_bps integer not null default 250
    check (tip_application_fee_bps between 0 and 10000),
  is_default boolean not null default false,
  effective_from timestamptz not null default timezone('utc', now()),
  effective_to timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index platform_fees_one_default_idx
  on public.platform_fees (is_default)
  where is_default;

create trigger platform_fees_set_updated_at
  before update on public.platform_fees
  for each row execute function public.set_updated_at();

create table public.payment_intents (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  payment_customer_id uuid references public.payment_customers (id) on delete set null,
  connected_account_id uuid references public.connected_accounts (id) on delete set null,
  stripe_payment_intent_id text unique,
  stripe_checkout_session_id text unique,
  kind text not null default 'booking'
    check (kind in ('booking', 'deposit', 'tip', 'cancellation_fee', 'invoice')),
  amount_cents integer not null check (amount_cents >= 0),
  application_fee_cents integer not null default 0 check (application_fee_cents >= 0),
  currency text not null default 'usd',
  status public.payment_status not null default 'pending',
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index payment_intents_studio_id_idx on public.payment_intents (studio_id);
create index payment_intents_appointment_id_idx on public.payment_intents (appointment_id);
create index payment_intents_status_idx on public.payment_intents (status);

create trigger payment_intents_set_updated_at
  before update on public.payment_intents
  for each row execute function public.set_updated_at();

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  payment_intent_id uuid references public.payment_intents (id) on delete set null,
  appointment_id uuid references public.appointments (id) on delete set null,
  stripe_charge_id text unique,
  stripe_balance_transaction_id text,
  amount_cents integer not null,
  application_fee_cents integer not null default 0,
  net_cents integer not null,
  currency text not null default 'usd',
  status public.payment_status not null,
  processed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index transactions_studio_processed_idx
  on public.transactions (studio_id, processed_at desc);

create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

create table public.tips (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  staff_profile_id uuid references public.staff_profiles (id) on delete set null,
  payment_intent_id uuid references public.payment_intents (id) on delete set null,
  amount_cents integer not null check (amount_cents > 0),
  application_fee_cents integer not null default 0 check (application_fee_cents >= 0),
  currency text not null default 'usd',
  status public.payment_status not null default 'pending',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index tips_appointment_id_idx on public.tips (appointment_id);

create trigger tips_set_updated_at
  before update on public.tips
  for each row execute function public.set_updated_at();

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  payment_intent_id uuid not null references public.payment_intents (id) on delete restrict,
  transaction_id uuid references public.transactions (id) on delete set null,
  stripe_refund_id text unique,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'usd',
  reason text,
  status public.payment_status not null default 'pending',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger refunds_set_updated_at
  before update on public.refunds
  for each row execute function public.set_updated_at();

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  connected_account_id uuid not null references public.connected_accounts (id) on delete restrict,
  stripe_payout_id text unique,
  amount_cents integer not null check (amount_cents > 0),
  currency text not null default 'usd',
  status public.payout_status not null default 'pending',
  arrival_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index payouts_studio_id_idx on public.payouts (studio_id, created_at desc);

create trigger payouts_set_updated_at
  before update on public.payouts
  for each row execute function public.set_updated_at();

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_profile_id uuid not null references public.client_profiles (id) on delete restrict,
  appointment_id uuid references public.appointments (id) on delete set null,
  invoice_number text not null,
  amount_due_cents integer not null check (amount_due_cents >= 0),
  amount_paid_cents integer not null default 0 check (amount_paid_cents >= 0),
  currency text not null default 'usd',
  status text not null default 'draft'
    check (status in ('draft', 'open', 'paid', 'void', 'uncollectible')),
  due_at timestamptz,
  paid_at timestamptz,
  line_items jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (studio_id, invoice_number)
);

create trigger invoices_set_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();
