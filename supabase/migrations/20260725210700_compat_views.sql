-- =============================================================================
-- Blendr Migration 008: Compatibility views for existing Next.js feature modules
-- Prefer new tables (client_profiles, payment_intents, connected_accounts,
-- platform_fees) for new code. These views bridge the prior MVP table names.
-- =============================================================================

-- Singleton fee settings (read/update via instead-of triggers for admin UI)
create or replace view public.platform_settings
with (security_invoker = true)
as
select
  1::integer as id,
  pf.application_fee_bps,
  pf.tip_application_fee_bps,
  '{}'::jsonb as feature_flags,
  pf.updated_at,
  pf.created_by as updated_by
from public.platform_fees pf
where pf.is_default
limit 1;

create or replace function public.platform_settings_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.platform_fees
  set
    application_fee_bps = new.application_fee_bps,
    tip_application_fee_bps = new.tip_application_fee_bps,
    created_by = coalesce(new.updated_by, created_by)
  where is_default;
  return new;
end;
$$;

create trigger platform_settings_instead_of_update
  instead of update on public.platform_settings
  for each row execute function public.platform_settings_update();

comment on view public.platform_settings is
  'COMPAT: maps to platform_fees (is_default). Prefer platform_fees in new code.';

create or replace view public.stripe_connect_accounts
with (security_invoker = true)
as
select
  id,
  studio_id,
  stripe_account_id,
  status,
  charges_enabled,
  payouts_enabled,
  details_submitted,
  created_at,
  updated_at
from public.connected_accounts;

comment on view public.stripe_connect_accounts is
  'COMPAT: alias of connected_accounts. Prefer connected_accounts in new code.';

create or replace view public.payments
with (security_invoker = true)
as
select
  id,
  studio_id,
  appointment_id,
  null::uuid as client_id,
  amount_cents,
  application_fee_cents,
  currency,
  status,
  stripe_checkout_session_id,
  stripe_payment_intent_id,
  null::text as stripe_charge_id,
  metadata,
  created_at,
  updated_at
from public.payment_intents;

comment on view public.payments is
  'COMPAT: read alias of payment_intents. Writes should target payment_intents.';

-- Studio-scoped client CRM rows shaped like the old clients table
create or replace view public.clients
with (security_invoker = true)
as
select
  sc.id,
  sc.studio_id,
  cp.user_id as profile_id,
  cp.full_name,
  cp.email,
  cp.phone,
  cp.notes_private as notes,
  sc.created_at,
  sc.updated_at
from public.studio_clients sc
join public.client_profiles cp on cp.id = sc.client_profile_id
where sc.deleted_at is null
  and cp.deleted_at is null;

comment on view public.clients is
  'COMPAT: studio_clients + client_profiles. Prefer those tables in new code.';
