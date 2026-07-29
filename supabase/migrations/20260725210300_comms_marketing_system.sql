-- =============================================================================
-- Blendr Migration 004: Communication, reputation, marketing, subscriptions,
-- files, system
-- =============================================================================

-- -----------------------------------------------------------------------------
-- COMMUNICATION
-- -----------------------------------------------------------------------------

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  subject text,
  appointment_id uuid references public.appointments (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  last_message_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index conversations_studio_id_idx
  on public.conversations (studio_id, last_message_at desc nulls last)
  where deleted_at is null;

create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

create table public.conversation_members (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz,
  joined_at timestamptz not null default timezone('utc', now()),
  unique (conversation_id, profile_id)
);

create index conversation_members_profile_id_idx
  on public.conversation_members (profile_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  body text not null,
  message_type public.message_type not null default 'text',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint messages_body_not_empty check (length(trim(body)) > 0)
);

create index messages_conversation_created_idx
  on public.messages (conversation_id, created_at)
  where deleted_at is null;

create trigger messages_set_updated_at
  before update on public.messages
  for each row execute function public.set_updated_at();

create table public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  storage_path text not null,
  file_name text,
  content_type text,
  byte_size integer check (byte_size is null or byte_size >= 0),
  created_at timestamptz not null default timezone('utc', now())
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  studio_id uuid references public.studios (id) on delete set null,
  channel public.notification_channel not null default 'in_app',
  title text not null,
  body text not null,
  href text,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index notifications_recipient_unread_idx
  on public.notifications (recipient_id, created_at desc)
  where read_at is null;

create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  channel public.notification_channel not null,
  category text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (profile_id, channel, category)
);

create trigger notification_preferences_set_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

create table public.email_logs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid references public.studios (id) on delete set null,
  profile_id uuid references public.profiles (id) on delete set null,
  to_email text not null,
  subject text not null,
  provider_message_id text,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'delivered', 'bounced', 'failed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index email_logs_created_at_idx on public.email_logs (created_at desc);

create table public.sms_logs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid references public.studios (id) on delete set null,
  profile_id uuid references public.profiles (id) on delete set null,
  to_phone text not null,
  body text not null,
  provider_message_id text,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'delivered', 'undelivered', 'failed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index sms_logs_created_at_idx on public.sms_logs (created_at desc);

-- -----------------------------------------------------------------------------
-- REPUTATION
-- -----------------------------------------------------------------------------

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  appointment_id uuid unique references public.appointments (id) on delete set null,
  client_profile_id uuid not null references public.client_profiles (id) on delete cascade,
  staff_profile_id uuid references public.staff_profiles (id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text,
  status public.review_status not null default 'published',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index reviews_studio_status_idx
  on public.reviews (studio_id, status, created_at desc)
  where deleted_at is null;

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

create table public.review_responses (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null unique references public.reviews (id) on delete cascade,
  responder_id uuid references public.profiles (id) on delete set null,
  body text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint review_responses_body_not_empty check (length(trim(body)) > 0)
);

create trigger review_responses_set_updated_at
  before update on public.review_responses
  for each row execute function public.set_updated_at();

create table public.review_reports (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews (id) on delete cascade,
  reporter_id uuid references public.profiles (id) on delete set null,
  reason text not null,
  status text not null default 'open'
    check (status in ('open', 'reviewed', 'dismissed', 'actioned')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger review_reports_set_updated_at
  before update on public.review_reports
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- MARKETING
-- -----------------------------------------------------------------------------

create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  code text not null,
  description text,
  percent_off_bps integer check (percent_off_bps is null or percent_off_bps between 1 and 10000),
  amount_off_cents integer check (amount_off_cents is null or amount_off_cents > 0),
  max_redemptions integer check (max_redemptions is null or max_redemptions > 0),
  redemption_count integer not null default 0 check (redemption_count >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (studio_id, code),
  constraint discount_codes_one_discount_type check (
    (percent_off_bps is not null)::int + (amount_off_cents is not null)::int = 1
  )
);

create trigger discount_codes_set_updated_at
  before update on public.discount_codes
  for each row execute function public.set_updated_at();

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  name text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  rules jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger promotions_set_updated_at
  before update on public.promotions
  for each row execute function public.set_updated_at();

create table public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  code text not null,
  initial_balance_cents integer not null check (initial_balance_cents > 0),
  balance_cents integer not null check (balance_cents >= 0),
  currency text not null default 'usd',
  purchaser_client_id uuid references public.client_profiles (id) on delete set null,
  recipient_email text,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (studio_id, code),
  constraint gift_cards_balance_lte_initial check (balance_cents <= initial_balance_cents)
);

create trigger gift_cards_set_updated_at
  before update on public.gift_cards
  for each row execute function public.set_updated_at();

create table public.loyalty_accounts (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_profile_id uuid not null references public.client_profiles (id) on delete cascade,
  points_balance integer not null default 0 check (points_balance >= 0),
  lifetime_points integer not null default 0 check (lifetime_points >= 0),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (studio_id, client_profile_id)
);

create trigger loyalty_accounts_set_updated_at
  before update on public.loyalty_accounts
  for each row execute function public.set_updated_at();

create table public.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  loyalty_account_id uuid not null references public.loyalty_accounts (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  points_delta integer not null,
  reason text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index loyalty_transactions_account_idx
  on public.loyalty_transactions (loyalty_account_id, created_at desc);

-- -----------------------------------------------------------------------------
-- SUBSCRIPTIONS
-- -----------------------------------------------------------------------------

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'usd',
  interval text not null check (interval in ('month', 'year')),
  stripe_price_id text unique,
  features jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger subscription_plans_set_updated_at
  before update on public.subscription_plans
  for each row execute function public.set_updated_at();

create table public.studio_subscriptions (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null unique references public.studios (id) on delete cascade,
  plan_id uuid not null references public.subscription_plans (id) on delete restrict,
  stripe_subscription_id text unique,
  status public.subscription_status not null default 'trialing',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger studio_subscriptions_set_updated_at
  before update on public.studio_subscriptions
  for each row execute function public.set_updated_at();

create table public.subscription_usage (
  id uuid primary key default gen_random_uuid(),
  studio_subscription_id uuid not null references public.studio_subscriptions (id) on delete cascade,
  metric_key text not null,
  quantity integer not null default 0 check (quantity >= 0),
  period_start timestamptz not null,
  period_end timestamptz not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (studio_subscription_id, metric_key, period_start),
  constraint subscription_usage_period_order check (period_start < period_end)
);

create trigger subscription_usage_set_updated_at
  before update on public.subscription_usage
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- FILES
-- -----------------------------------------------------------------------------

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid references public.studios (id) on delete cascade,
  owner_id uuid references public.profiles (id) on delete set null,
  bucket text not null,
  storage_path text not null,
  file_name text,
  content_type text,
  byte_size integer check (byte_size is null or byte_size >= 0),
  checksum text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  unique (bucket, storage_path)
);

create index media_assets_studio_id_idx
  on public.media_assets (studio_id)
  where deleted_at is null;

create trigger media_assets_set_updated_at
  before update on public.media_assets
  for each row execute function public.set_updated_at();

create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  staff_profile_id uuid references public.staff_profiles (id) on delete set null,
  media_asset_id uuid not null references public.media_assets (id) on delete cascade,
  title text,
  description text,
  sort_order integer not null default 0,
  is_public boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index portfolio_items_studio_public_idx
  on public.portfolio_items (studio_id, sort_order)
  where deleted_at is null and is_public;

create trigger portfolio_items_set_updated_at
  before update on public.portfolio_items
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- SYSTEM
-- -----------------------------------------------------------------------------

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  event_id text not null,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz,
  error text,
  created_at timestamptz not null default timezone('utc', now()),
  unique (provider, event_id)
);

create index webhook_events_unprocessed_idx
  on public.webhook_events (created_at)
  where processed_at is null;

create table public.idempotency_keys (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  scope text not null,
  request_hash text,
  response jsonb,
  locked_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index idempotency_keys_expires_idx on public.idempotency_keys (expires_at);

create table public.feature_flags (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  description text,
  enabled boolean not null default false,
  rollout_percentage integer not null default 100
    check (rollout_percentage between 0 and 100),
  rules jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger feature_flags_set_updated_at
  before update on public.feature_flags
  for each row execute function public.set_updated_at();
