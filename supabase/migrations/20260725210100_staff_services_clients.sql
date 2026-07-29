-- =============================================================================
-- Blendr Migration 002: Staff, services, clients
-- =============================================================================

-- -----------------------------------------------------------------------------
-- STAFF
-- -----------------------------------------------------------------------------

create table public.staff_profiles (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  studio_member_id uuid not null references public.studio_members (id) on delete cascade,
  display_name text not null,
  bio text,
  title text,
  avatar_url text,
  is_bookable boolean not null default true,
  buffer_before_minutes integer,
  buffer_after_minutes integer,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  unique (studio_id, user_id),
  unique (studio_member_id),
  constraint staff_buffer_before_nonneg check (
    buffer_before_minutes is null or buffer_before_minutes >= 0
  ),
  constraint staff_buffer_after_nonneg check (
    buffer_after_minutes is null or buffer_after_minutes >= 0
  )
);

create index staff_profiles_studio_bookable_idx
  on public.staff_profiles (studio_id)
  where deleted_at is null and is_bookable;

create trigger staff_profiles_set_updated_at
  before update on public.staff_profiles
  for each row execute function public.set_updated_at();

create table public.staff_locations (
  staff_profile_id uuid not null references public.staff_profiles (id) on delete cascade,
  location_id uuid not null references public.studio_locations (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (staff_profile_id, location_id)
);

create table public.staff_availability (
  id uuid primary key default gen_random_uuid(),
  staff_profile_id uuid not null references public.staff_profiles (id) on delete cascade,
  location_id uuid references public.studio_locations (id) on delete set null,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint staff_availability_time_order check (start_time < end_time)
);

create index staff_availability_staff_day_idx
  on public.staff_availability (staff_profile_id, day_of_week);

create trigger staff_availability_set_updated_at
  before update on public.staff_availability
  for each row execute function public.set_updated_at();

create table public.staff_breaks (
  id uuid primary key default gen_random_uuid(),
  staff_profile_id uuid not null references public.staff_profiles (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  label text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint staff_breaks_time_order check (start_time < end_time)
);

create trigger staff_breaks_set_updated_at
  before update on public.staff_breaks
  for each row execute function public.set_updated_at();

create table public.blocked_time (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  staff_profile_id uuid references public.staff_profiles (id) on delete cascade,
  location_id uuid references public.studio_locations (id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint blocked_time_order check (starts_at < ends_at)
);

create index blocked_time_staff_range_idx
  on public.blocked_time (staff_profile_id, starts_at, ends_at);

create index blocked_time_studio_range_idx
  on public.blocked_time (studio_id, starts_at, ends_at);

create trigger blocked_time_set_updated_at
  before update on public.blocked_time
  for each row execute function public.set_updated_at();

create table public.staff_invites (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  email text not null,
  role public.studio_member_role not null default 'staff',
  token_hash text not null unique,
  status public.invite_status not null default 'pending',
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_user_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint staff_invites_email_format check (email ~* '^[^@]+@[^@]+\.[^@]+$')
);

create index staff_invites_studio_email_idx on public.staff_invites (studio_id, email);
create index staff_invites_status_idx on public.staff_invites (status) where status = 'pending';

create trigger staff_invites_set_updated_at
  before update on public.staff_invites
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- SERVICES
-- -----------------------------------------------------------------------------

create table public.service_categories (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  name text not null,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  unique (studio_id, name)
);

create trigger service_categories_set_updated_at
  before update on public.service_categories
  for each row execute function public.set_updated_at();

create table public.services (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  category_id uuid references public.service_categories (id) on delete set null,
  name text not null,
  description text,
  duration_minutes integer not null check (duration_minutes > 0),
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'usd',
  buffer_before_minutes integer not null default 0 check (buffer_before_minutes >= 0),
  buffer_after_minutes integer not null default 0 check (buffer_after_minutes >= 0),
  deposit_cents integer not null default 0 check (deposit_cents >= 0),
  is_active boolean not null default true,
  is_bookable_online boolean not null default true,
  sort_order integer not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint services_currency_format check (currency ~ '^[a-z]{3}$'),
  constraint services_deposit_lte_price check (deposit_cents <= price_cents)
);

create index services_studio_active_idx
  on public.services (studio_id, sort_order)
  where deleted_at is null and is_active;

create trigger services_set_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

create table public.staff_services (
  staff_profile_id uuid not null references public.staff_profiles (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  custom_price_cents integer check (custom_price_cents is null or custom_price_cents >= 0),
  custom_duration_minutes integer check (
    custom_duration_minutes is null or custom_duration_minutes > 0
  ),
  created_at timestamptz not null default timezone('utc', now()),
  primary key (staff_profile_id, service_id)
);

create table public.service_addons (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  service_id uuid references public.services (id) on delete cascade,
  name text not null,
  description text,
  duration_minutes integer not null default 0 check (duration_minutes >= 0),
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'usd',
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create index service_addons_service_id_idx
  on public.service_addons (service_id)
  where deleted_at is null and is_active;

create trigger service_addons_set_updated_at
  before update on public.service_addons
  for each row execute function public.set_updated_at();

create table public.service_variants (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  name text not null,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  price_cents integer check (price_cents is null or price_cents >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  unique (service_id, name)
);

create trigger service_variants_set_updated_at
  before update on public.service_variants
  for each row execute function public.set_updated_at();

create table public.service_images (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz
);

create trigger service_images_set_updated_at
  before update on public.service_images
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- CLIENTS
-- -----------------------------------------------------------------------------

create table public.client_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles (id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  date_of_birth date,
  notes_private text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint client_profiles_email_format check (
    email is null or email ~* '^[^@]+@[^@]+\.[^@]+$'
  )
);

create index client_profiles_email_idx on public.client_profiles (email) where deleted_at is null;
create index client_profiles_phone_idx on public.client_profiles (phone) where deleted_at is null;

create trigger client_profiles_set_updated_at
  before update on public.client_profiles
  for each row execute function public.set_updated_at();

create table public.studio_clients (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_profile_id uuid not null references public.client_profiles (id) on delete cascade,
  first_visit_at timestamptz,
  last_visit_at timestamptz,
  visit_count integer not null default 0 check (visit_count >= 0),
  lifetime_spend_cents integer not null default 0 check (lifetime_spend_cents >= 0),
  blocked boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  unique (studio_id, client_profile_id)
);

create index studio_clients_studio_id_idx
  on public.studio_clients (studio_id)
  where deleted_at is null;

create trigger studio_clients_set_updated_at
  before update on public.studio_clients
  for each row execute function public.set_updated_at();

create table public.client_notes (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  client_profile_id uuid not null references public.client_profiles (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null,
  is_pinned boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  deleted_at timestamptz,
  constraint client_notes_body_not_empty check (length(trim(body)) > 0)
);

create index client_notes_client_idx
  on public.client_notes (studio_id, client_profile_id, created_at desc)
  where deleted_at is null;

create trigger client_notes_set_updated_at
  before update on public.client_notes
  for each row execute function public.set_updated_at();

create table public.client_tags (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.studios (id) on delete cascade,
  name text not null,
  color text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (studio_id, name)
);

create trigger client_tags_set_updated_at
  before update on public.client_tags
  for each row execute function public.set_updated_at();

create table public.studio_client_tags (
  studio_client_id uuid not null references public.studio_clients (id) on delete cascade,
  tag_id uuid not null references public.client_tags (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (studio_client_id, tag_id)
);

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  studio_id uuid not null references public.studios (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, studio_id)
);

create index favorites_user_id_idx on public.favorites (user_id);
