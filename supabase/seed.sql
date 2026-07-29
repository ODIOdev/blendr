-- =============================================================================
-- Blendr seed.sql — demo data for local development
-- Passwords for all demo users: BlendrDemo!23
-- =============================================================================

create extension if not exists "pgcrypto";

-- Stable demo UUIDs
-- owner:  11111111-1111-1111-1111-111111111111
-- staff:  22222222-2222-2222-2222-222222222222
-- client: 33333333-3333-3333-3333-333333333333
-- admin:  44444444-4444-4444-4444-444444444444
-- studio: aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa

-- -----------------------------------------------------------------------------
-- Platform catalog
-- -----------------------------------------------------------------------------

insert into public.role_permissions (role, permission_key, description) values
  ('client', 'client.appointments.read', 'Read own appointments'),
  ('client', 'client.appointments.write', 'Create/reschedule own appointments'),
  ('business_owner', 'studio.manage', 'Full studio management'),
  ('business_owner', 'studio.payments.read', 'Read studio payments'),
  ('studio_admin', 'studio.manage', 'Manage studio operations'),
  ('staff', 'studio.appointments.read', 'Read assigned appointments'),
  ('staff', 'studio.appointments.write', 'Update assigned appointments'),
  ('platform_admin', 'platform.manage', 'Full platform administration')
on conflict do nothing;

insert into public.platform_fees (
  name, application_fee_bps, tip_application_fee_bps, is_default
) values ('default', 250, 250, true)
on conflict do nothing;

insert into public.feature_flags (key, description, enabled) values
  ('booking_tips', 'Allow post-appointment tips', true),
  ('sms_reminders', 'Send SMS appointment reminders', true),
  ('waitlist', 'Enable waitlist entries', true),
  ('gift_cards', 'Enable gift cards', false)
on conflict (key) do update
set enabled = excluded.enabled,
    description = excluded.description;

insert into public.subscription_plans (code, name, description, price_cents, interval, features) values
  ('starter', 'Starter', 'Solo operators', 2900, 'month', '{"staff_seats":1,"locations":1}'::jsonb),
  ('growth', 'Growth', 'Growing studios', 7900, 'month', '{"staff_seats":5,"locations":2}'::jsonb),
  ('scale', 'Scale', 'Multi-location', 14900, 'month', '{"staff_seats":25,"locations":10}'::jsonb)
on conflict (code) do nothing;

insert into public.studio_categories (slug, name, description, sort_order) values
  ('barber', 'Barber', 'Cuts, fades, beard work', 1),
  ('hair', 'Hair', 'Styling and color', 2),
  ('nails', 'Nails', 'Manicure and pedicure', 3),
  ('lashes', 'Lashes', 'Lash extensions and lifts', 4),
  ('esthetician', 'Skin', 'Facials and esthetics', 5)
on conflict (slug) do nothing;

-- -----------------------------------------------------------------------------
-- Demo auth users
-- -----------------------------------------------------------------------------

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-1111-1111-111111111111',
    'authenticated',
    'authenticated',
    'owner@blendr.demo',
    crypt('BlendrDemo!23', gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Marcus Cole"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now()),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-2222-2222-222222222222',
    'authenticated',
    'authenticated',
    'staff@blendr.demo',
    crypt('BlendrDemo!23', gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Ava Rivera"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now()),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '33333333-3333-3333-3333-333333333333',
    'authenticated',
    'authenticated',
    'client@blendr.demo',
    crypt('BlendrDemo!23', gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Jayden Brooks"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now()),
    '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '44444444-4444-4444-4444-444444444444',
    'authenticated',
    'authenticated',
    'admin@blendr.demo',
    crypt('BlendrDemo!23', gen_salt('bf')),
    timezone('utc', now()),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"full_name":"Blendr Admin"}'::jsonb,
    timezone('utc', now()),
    timezone('utc', now()),
    '', '', '', ''
  )
on conflict (id) do nothing;

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
select
  u.id,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email),
  'email',
  u.id::text,
  timezone('utc', now()),
  timezone('utc', now()),
  timezone('utc', now())
from auth.users u
where u.id in (
  '11111111-1111-1111-1111-111111111111',
  '22222222-2222-2222-2222-222222222222',
  '33333333-3333-3333-3333-333333333333',
  '44444444-4444-4444-4444-444444444444'
)
on conflict do nothing;

-- Profiles are created by trigger; update roles/details
update public.profiles
set
  full_name = 'Marcus Cole',
  primary_role = 'business_owner',
  onboarding_completed = true,
  phone = '+12125550101'
where id = '11111111-1111-1111-1111-111111111111';

update public.profiles
set
  full_name = 'Ava Rivera',
  primary_role = 'staff',
  onboarding_completed = true,
  phone = '+12125550102'
where id = '22222222-2222-2222-2222-222222222222';

update public.profiles
set
  full_name = 'Jayden Brooks',
  primary_role = 'client',
  onboarding_completed = true,
  phone = '+12125550103'
where id = '33333333-3333-3333-3333-333333333333';

update public.profiles
set
  full_name = 'Blendr Admin',
  primary_role = 'platform_admin',
  onboarding_completed = true
where id = '44444444-4444-4444-4444-444444444444';

insert into public.user_roles (user_id, role, studio_id, is_active) values
  ('11111111-1111-1111-1111-111111111111', 'business_owner', null, true),
  ('22222222-2222-2222-2222-222222222222', 'staff', null, true),
  ('44444444-4444-4444-4444-444444444444', 'platform_admin', null, true)
on conflict do nothing;

-- -----------------------------------------------------------------------------
-- Sample studio
-- -----------------------------------------------------------------------------

insert into public.studios (
  id, owner_id, name, slug, profession, description, phone, email,
  timezone, currency, is_published, is_accepting_bookings,
  buffer_before_minutes, buffer_after_minutes,
  deposit_required, deposit_bps, cancellation_fee_bps, cancellation_window_hours,
  created_by
) values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '11111111-1111-1111-1111-111111111111',
  'Cole Cuts',
  'cole-cuts',
  'barber',
  'Precision fades and classic cuts in Brooklyn.',
  '+12125550900',
  'hello@colecuts.demo',
  'America/New_York',
  'usd',
  true,
  true,
  5,
  10,
  true,
  2000,
  5000,
  24,
  '11111111-1111-1111-1111-111111111111'
)
on conflict (id) do nothing;

insert into public.studio_settings (studio_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
on conflict (studio_id) do nothing;

insert into public.studio_locations (
  id, studio_id, name, address_line1, city, state, postal_code, country, is_primary
) values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Main Chair',
  '184 Atlantic Ave',
  'Brooklyn',
  'NY',
  '11201',
  'US',
  true
)
on conflict (id) do nothing;

insert into public.studio_hours (studio_id, location_id, day_of_week, opens_at, closes_at, is_closed)
select
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  d,
  '09:00'::time,
  '19:00'::time,
  d = 0
from generate_series(0, 6) as d
on conflict do nothing;

insert into public.studio_category_links (studio_id, category_id)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', c.id
from public.studio_categories c
where c.slug = 'barber'
on conflict do nothing;

insert into public.studio_members (
  id, studio_id, user_id, role, status, title, is_bookable, joined_at, created_by
) values
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'owner',
    'active',
    'Owner / Barber',
    true,
    timezone('utc', now()),
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '22222222-2222-2222-2222-222222222222',
    'staff',
    'active',
    'Barber',
    true,
    timezone('utc', now()),
    '11111111-1111-1111-1111-111111111111'
  )
on conflict (studio_id, user_id) do nothing;

insert into public.staff_profiles (
  id, studio_id, user_id, studio_member_id, display_name, bio, title, is_bookable
) values
  (
    'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'Marcus Cole',
    'Owner barber specializing in skin fades.',
    'Owner / Barber',
    true
  ),
  (
    'ffffffff-ffff-ffff-ffff-ffffffffffff',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '22222222-2222-2222-2222-222222222222',
    'dddddddd-dddd-dddd-dddd-dddddddddddd',
    'Ava Rivera',
    'Beard specialist and classic cuts.',
    'Barber',
    true
  )
on conflict (studio_id, user_id) do nothing;

insert into public.staff_locations (staff_profile_id, location_id) values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
on conflict do nothing;

insert into public.staff_availability (staff_profile_id, location_id, day_of_week, start_time, end_time)
select sp.id, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', d, '09:00'::time, '18:00'::time
from public.staff_profiles sp
cross join generate_series(1, 5) as d
where sp.studio_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
on conflict do nothing;

insert into public.service_categories (id, studio_id, name, sort_order) values
  ('10101010-1010-1010-1010-101010101010', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Cuts', 1)
on conflict do nothing;

insert into public.services (
  id, studio_id, category_id, name, description, duration_minutes, price_cents,
  buffer_before_minutes, buffer_after_minutes, deposit_cents, is_active, created_by
) values
  (
    '20202020-2020-2020-2020-202020202020',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '10101010-1010-1010-1010-101010101010',
    'Skin Fade',
    'Clean skin fade with detail.',
    45,
    4500,
    5,
    10,
    1000,
    true,
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    '30303030-3030-3030-3030-303030303030',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '10101010-1010-1010-1010-101010101010',
    'Cut + Beard',
    'Haircut with beard lineup.',
    60,
    6000,
    5,
    10,
    1500,
    true,
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    '40404040-4040-4040-4040-404040404040',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '10101010-1010-1010-1010-101010101010',
    'Beard Lineup',
    'Shape-up only.',
    20,
    2500,
    0,
    5,
    0,
    true,
    '11111111-1111-1111-1111-111111111111'
  )
on conflict (id) do nothing;

insert into public.staff_services (staff_profile_id, service_id)
select sp.id, svc.id
from public.staff_profiles sp
cross join public.services svc
where sp.studio_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  and svc.studio_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
on conflict do nothing;

insert into public.client_profiles (
  id, user_id, full_name, email, phone
) values (
  '50505050-5050-5050-5050-505050505050',
  '33333333-3333-3333-3333-333333333333',
  'Jayden Brooks',
  'client@blendr.demo',
  '+12125550103'
)
on conflict (id) do nothing;

insert into public.studio_clients (
  id, studio_id, client_profile_id, visit_count, lifetime_spend_cents, first_visit_at, last_visit_at
) values (
  '60606060-6060-6060-6060-606060606060',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '50505050-5050-5050-5050-505050505050',
  3,
  15000,
  timezone('utc', now()) - interval '30 days',
  timezone('utc', now()) - interval '2 days'
)
on conflict (studio_id, client_profile_id) do nothing;

insert into public.client_notes (studio_id, client_profile_id, author_id, body, is_pinned)
values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '50505050-5050-5050-5050-505050505050',
  '11111111-1111-1111-1111-111111111111',
  'Prefers tight temples. Photo on file.',
  true
);

-- Sample confirmed appointment tomorrow 14:00 America/New_York
insert into public.appointments (
  id, studio_id, location_id, client_profile_id, staff_profile_id, status,
  starts_at, ends_at, buffer_before_minutes, buffer_after_minutes, timezone,
  currency, subtotal_cents, discount_cents, tip_cents, tax_cents, total_cents,
  deposit_cents, amount_paid_cents, hold_status, created_by
) values (
  '70707070-7070-7070-7070-707070707070',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  '50505050-5050-5050-5050-505050505050',
  'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  'confirmed',
  ((current_date + 1) + time '14:00') at time zone 'America/New_York',
  ((current_date + 1) + time '14:45') at time zone 'America/New_York',
  5,
  10,
  'America/New_York',
  'usd',
  4500,
  0,
  0,
  0,
  4500,
  1000,
  1000,
  'converted',
  '33333333-3333-3333-3333-333333333333'
)
on conflict (id) do nothing;

insert into public.appointment_services (
  appointment_id, service_id, service_name, duration_minutes,
  unit_price_cents, quantity, line_total_cents, currency
) values (
  '70707070-7070-7070-7070-707070707070',
  '20202020-2020-2020-2020-202020202020',
  'Skin Fade',
  45,
  4500,
  1,
  4500,
  'usd'
);

insert into public.appointment_status_history (
  appointment_id, from_status, to_status, changed_by, reason
) values (
  '70707070-7070-7070-7070-707070707070',
  'awaiting_deposit',
  'confirmed',
  '33333333-3333-3333-3333-333333333333',
  'seed_data'
);

insert into public.connected_accounts (
  studio_id, stripe_account_id, status, charges_enabled, payouts_enabled, details_submitted
) values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'acct_demo_cole_cuts',
  'enabled',
  true,
  true,
  true
)
on conflict (studio_id) do nothing;

insert into public.studio_subscriptions (studio_id, plan_id, status, current_period_start, current_period_end)
select
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  p.id,
  'active',
  timezone('utc', now()),
  timezone('utc', now()) + interval '30 days'
from public.subscription_plans p
where p.code = 'growth'
on conflict (studio_id) do nothing;
