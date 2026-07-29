-- =============================================================================
-- Blendr Migration 009: Onboarding progress (resumeable multi-step drafts)
-- =============================================================================

create type public.onboarding_path as enum (
  'client',
  'business',
  'staff'
);

alter table public.profiles
  add column if not exists onboarding_path public.onboarding_path,
  add column if not exists onboarding_step integer not null default 1
    check (onboarding_step >= 1 and onboarding_step <= 20),
  add column if not exists onboarding_draft jsonb not null default '{}'::jsonb,
  add column if not exists preferred_language text not null default 'en',
  add column if not exists city text,
  add column if not exists state text,
  add column if not exists search_radius_miles integer
    check (search_radius_miles is null or search_radius_miles between 1 and 250),
  add column if not exists service_interests text[] not null default '{}',
  add column if not exists notify_email boolean not null default true,
  add column if not exists notify_sms boolean not null default true,
  add column if not exists notify_push boolean not null default true,
  add column if not exists notify_promotional boolean not null default false;

comment on column public.profiles.onboarding_draft is
  'Resumeable onboarding wizard payload. Role is never taken from the client; path is applied only by trusted server actions.';

comment on column public.profiles.onboarding_path is
  'Selected onboarding track. primary_role is assigned only on successful completion.';

-- Allow studios to flag mobile / house-call service
alter table public.studios
  add column if not exists offers_mobile_service boolean not null default false,
  add column if not exists social_links jsonb not null default '{}'::jsonb;

-- Staff invite lookup helper (service role / security definer)
create or replace function public.hash_invite_token(p_token text)
returns text
language sql
immutable
as $$
  select encode(digest(p_token, 'sha256'), 'hex');
$$;

create or replace function public.lookup_staff_invite(p_token text)
returns table (
  id uuid,
  studio_id uuid,
  email text,
  role public.studio_member_role,
  status public.invite_status,
  expires_at timestamptz,
  studio_name text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hash text := public.hash_invite_token(p_token);
begin
  return query
  select
    si.id,
    si.studio_id,
    si.email,
    si.role,
    si.status,
    si.expires_at,
    s.name as studio_name
  from public.staff_invites si
  join public.studios s on s.id = si.studio_id
  where si.token_hash = v_hash
    and si.status = 'pending'
    and si.expires_at > timezone('utc', now())
    and s.deleted_at is null;
end;
$$;

revoke all on function public.lookup_staff_invite(text) from public;
grant execute on function public.lookup_staff_invite(text) to authenticated, service_role;
grant execute on function public.hash_invite_token(text) to authenticated, service_role;
