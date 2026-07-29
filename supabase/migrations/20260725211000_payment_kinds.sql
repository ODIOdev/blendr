-- =============================================================================
-- Blendr Migration 011: Payment kinds + tip routing config
-- =============================================================================

alter table public.payment_intents
  drop constraint if exists payment_intents_kind_check;

alter table public.payment_intents
  add constraint payment_intents_kind_check
  check (kind in (
    'booking',
    'deposit',
    'balance',
    'tip',
    'cancellation_fee',
    'no_show_fee',
    'gift_card',
    'invoice'
  ));

-- Tip destination: studio (default) or assigned staff
alter table public.studio_settings
  add column if not exists tips_to text not null default 'studio'
    check (tips_to in ('studio', 'staff'));

comment on column public.studio_settings.tips_to is
  'Where tip net proceeds are attributed: studio ledger or assigned staff_profile.';
