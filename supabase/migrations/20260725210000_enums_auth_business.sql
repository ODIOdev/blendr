-- =============================================================================
-- Blendr Migration 001: Extensions, enums, helpers, authorization, business
-- =============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";
create extension if not exists "pg_trgm";

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------

create type public.user_role as enum (
  'client',
  'business_owner',
  'studio_admin',
  'staff',
  'platform_admin'
);

create type public.studio_member_role as enum (
  'owner',
  'admin',
  'staff',
  'receptionist'
);

create type public.studio_membership_status as enum (
  'invited',
  'active',
  'suspended',
  'removed'
);

create type public.appointment_status as enum (
  'pending',
  'awaiting_deposit',
  'confirmed',
  'checked_in',
  'in_progress',
  'completed',
  'cancelled_by_client',
  'cancelled_by_business',
  'no_show',
  'refunded'
);

create type public.payment_status as enum (
  'pending',
  'requires_action',
  'processing',
  'succeeded',
  'partially_refunded',
  'refunded',
  'failed',
  'cancelled'
);

create type public.connect_account_status as enum (
  'not_started',
  'pending',
  'restricted',
  'enabled',
  'rejected'
);

create type public.profession_type as enum (
  'barber',
  'hair_braider',
  'hair_stylist',
  'nail_technician',
  'lash_artist',
  'makeup_artist',
  'esthetician',
  'pet_groomer',
  'tattoo_artist',
  'waxing_specialist',
  'massage_therapist',
  'other'
);

create type public.hold_status as enum (
  'active',
  'converted',
  'expired',
  'released'
);

create type public.notification_channel as enum (
  'in_app',
  'email',
  'sms',
  'push'
);

create type public.review_status as enum (
  'published',
  'hidden',
  'flagged',
  'removed'
);

create type public.subscription_status as enum (
  'trialing',
  'active',
  'past_due',
  'cancelled',
  'incomplete'
);

create type public.payout_status as enum (
  'pending',
  'in_transit',
  'paid',
  'failed',
  'cancelled'
);

create type public.invite_status as enum (
  'pending',
  'accepted',
  'expired',
  'revoked'
);

create type public.message_type as enum (
  'text',
  'image',
  'system',
  'attachment'
);

-- -----------------------------------------------------------------------------
-- updated_at trigger helper
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Trigger function: sets updated_at to UTC now() on row update.';

-- -----------------------------------------------------------------------------
-- AUTHORIZATION
-- -----------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  avatar_url text,
  primary_role public.user_role not null default 'client',
  timezone text not null default 'America/New_York',
  locale text not null default 'en-US',
  onboarding_completed boolean not null default false,
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_email_format check (
    email is null or email ~* '^[^@]+@[^@]+\.[^@]+$'
  )
);

create index profiles_email_idx on public.profiles (email) where deleted_at is null;
create index profiles_primary_role_idx on public.profiles (primary_role) where deleted_at is null;
create index profiles_full_name_trgm_idx on public.profiles using gin (full_name gin_trgm_ops);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.user_role not null,
  studio_id uuid,
  granted_by uuid references public.profiles (id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, role, studio_id)
);

create index user_roles_user_id_idx on public.user_roles (user_id) where is_active;
create index user_roles_studio_id_idx on public.user_roles (studio_id) where is_active;

create trigger user_roles_set_updated_at
  before update on public.user_roles
  for each row execute function public.set_updated_at();

create table public.role_permissions (
  id uuid primary key default gen_random_uuid(),
  role public.user_role not null,
  permission_key text not null,
  description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (role, permission_key),
  constraint role_permissions_key_format check (permission_key ~ '^[a-z0-9]+(\\.[a-z0-9_]+)+$')
);

create trigger role_permissions_set_updated_at
  before update on public.role_permissions
  for each row execute function public.set_updated_at();

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  studio_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  ip_address inet,
  user_agent text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  constraint audit_logs_action_not_empty check (length(trim(action)) > 0)
);

create index audit_logs_actor_id_idx on public.audit_logs (actor_id);
create index audit_logs_studio_id_idx on public.audit_logs (studio_id);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

-- -----------------------------------------------------------------------------
-- BUSINESS
-- -----------------------------------------------------------------------------

create table public.studios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  name text not null,
  slug text not null,
  profession public.profession_type not null default 'other',
  tagline text,
  description text,
  phone text,
  email text,
  website_url text,
  timezone text not null default 'America/New_York',
  currency text not null default 'usd',
  country text not null default 'US',
  is_published boolean not null default false,
  is_accepting_bookings boolean not null default true,
  buffer_before_minutes integer not null default 0 check (buffer_before_minutes >= 0),
  buffer_after_minutes integer not null default 0 check (buffer_after_minutes >= 0),
  deposit_required boolean not null default false,
  deposit_bps integer not null default 0 check (deposit_bps between 0 and 10000),
  cancellation_fee_bps integer not null default 0 check (cancellation_fee_bps between 0 and 10000),
  cancellation_window_hours integer not null default 24 check (cancellation_window_hours >= 0),
  created_by uuid references public.profiles (id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint studios_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint studios_name_not_empty check (length(trim(name)) >= 2),
  constraint studios_currency_format check (currency ~ '^[a-z]{3}$')
);

create unique index studios_slug_unique_idx
  on public.studios (slug)
  where deleted_at is null;

create index studios_owner_id_idx on public.studios (owner_id) where deleted_at is null;
create index studios_published_idx on public.studios (is_published) where deleted_at is null and is_published;

create trigger studios_set_updated_at
  before update on public.studios
  for each row execute function public.set_updated_at();

-- FK from user_roles.studio_id after studios exists
alter table public.user_roles
  add constraint user_roles_studio_id_fkey
  foreign key (studio_id) references public.studios (id) on delete cascade;

alter table public.audit_logs
  add constraint audit_logs_studio_id_fkey
  foreign key (studio_id) references public.studios (id) on delete set null;

create table public.studio_members (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.studio_member_role not null,
  status public.studio_membership_status not null default 'invited',
  title text,
  is_bookable boolean not null default false,
  joined_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (studio_id, user_id)
);

create index studio_members_user_id_idx on public.studio_members (user_id) where deleted_at is null;
create index studio_members_studio_status_idx
  on public.studio_members (studio_id, status)
  where deleted_at is null;

create trigger studio_members_set_updated_at
  before update on public.studio_members
  for each row execute function public.set_updated_at();

create table public.studio_locations (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  name text not null default 'Main',
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state text,
  postal_code text,
  country text not null default 'US',
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  phone text,
  is_primary boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index studio_locations_studio_id_idx
  on public.studio_locations (studio_id)
  where deleted_at is null;

create trigger studio_locations_set_updated_at
  before update on public.studio_locations
  for each row execute function public.set_updated_at();

create table public.studio_hours (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  location_id uuid references public.studio_locations (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  opens_at time not null,
  closes_at time not null,
  is_closed boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint studio_hours_time_order check (is_closed or opens_at < closes_at),
  unique (studio_id, location_id, day_of_week)
);

create trigger studio_hours_set_updated_at
  before update on public.studio_hours
  for each row execute function public.set_updated_at();

create table public.studio_settings (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null unique references public.studios (id) on delete cascade,
  booking_lead_time_minutes integer not null default 60 check (booking_lead_time_minutes >= 0),
  booking_horizon_days integer not null default 60 check (booking_horizon_days between 1 and 365),
  auto_confirm_bookings boolean not null default false,
  require_card_on_file boolean not null default false,
  tip_suggestions_cents integer[] not null default '{500,1000,1500}',
  notify_email boolean not null default true,
  notify_sms boolean not null default true,
  branding jsonb not null default '{}'::jsonb,
  feature_overrides jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger studio_settings_set_updated_at
  before update on public.studio_settings
  for each row execute function public.set_updated_at();

create table public.studio_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger studio_categories_set_updated_at
  before update on public.studio_categories
  for each row execute function public.set_updated_at();

create table public.studio_category_links (
  studio_id uuid not null references public.studios (id) on delete cascade,
  category_id uuid not null references public.studio_categories (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (studio_id, category_id)
);

create table public.studio_images (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  is_cover boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index studio_images_studio_id_idx
  on public.studio_images (studio_id)
  where deleted_at is null;

create trigger studio_images_set_updated_at
  before update on public.studio_images
  for each row execute function public.set_updated_at();
