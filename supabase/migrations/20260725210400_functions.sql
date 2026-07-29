-- =============================================================================
-- Blendr Migration 005: PostgreSQL functions
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 8. Create profile when auth user is created
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, primary_role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    'client'
  );

  insert into public.user_roles (user_id, role, studio_id, is_active)
  values (new.id, 'client', null, true)
  on conflict do nothing;

  return new;
end;
$$;

comment on function public.handle_new_user() is
  'SECURITY DEFINER. Trigger on auth.users insert → creates profiles + default client user_roles row. Service-role equivalent privilege.';

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 9. Checking whether a user is a member of a studio
-- -----------------------------------------------------------------------------

create or replace function public.is_studio_member(p_studio_id uuid, p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.studio_members m
    where m.studio_id = p_studio_id
      and m.user_id = coalesce(p_user_id, auth.uid())
      and m.status = 'active'
      and m.deleted_at is null
  );
$$;

comment on function public.is_studio_member(uuid, uuid) is
  'SECURITY DEFINER. Returns true if user is an active studio member.';

-- -----------------------------------------------------------------------------
-- 10. Checking whether a user has a required studio role
-- -----------------------------------------------------------------------------

create or replace function public.has_studio_role(
  p_studio_id uuid,
  p_roles public.studio_member_role[],
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.studio_members m
    where m.studio_id = p_studio_id
      and m.user_id = coalesce(p_user_id, auth.uid())
      and m.status = 'active'
      and m.deleted_at is null
      and m.role = any (p_roles)
  );
$$;

comment on function public.has_studio_role(uuid, public.studio_member_role[], uuid) is
  'SECURITY DEFINER. Returns true if user has one of the required active studio roles.';

create or replace function public.is_platform_admin(p_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = coalesce(p_user_id, auth.uid())
      and p.primary_role = 'platform_admin'
      and p.deleted_at is null
  )
  or exists (
    select 1
    from public.user_roles ur
    where ur.user_id = coalesce(p_user_id, auth.uid())
      and ur.role = 'platform_admin'
      and ur.is_active
  );
$$;

comment on function public.is_platform_admin(uuid) is
  'SECURITY DEFINER. Platform admin check via profiles.primary_role or user_roles.';

create or replace function public.owns_client_profile(p_client_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.client_profiles cp
    where cp.id = p_client_profile_id
      and cp.user_id = auth.uid()
      and cp.deleted_at is null
  );
$$;

-- -----------------------------------------------------------------------------
-- 2. Calculating appointment totals (server-side)
-- -----------------------------------------------------------------------------

create or replace function public.calculate_appointment_totals(p_appointment_id uuid)
returns table (
  subtotal_cents integer,
  discount_cents integer,
  tip_cents integer,
  tax_cents integer,
  total_cents integer,
  deposit_cents integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_subtotal integer := 0;
  v_discount integer := 0;
  v_tip integer := 0;
  v_tax integer := 0;
  v_deposit integer := 0;
  v_addon integer := 0;
begin
  select coalesce(sum(aps.line_total_cents), 0)
  into v_subtotal
  from public.appointment_services aps
  where aps.appointment_id = p_appointment_id;

  select coalesce(sum(asa.line_total_cents), 0)
  into v_addon
  from public.appointment_service_addons asa
  join public.appointment_services aps on aps.id = asa.appointment_service_id
  where aps.appointment_id = p_appointment_id;

  v_subtotal := v_subtotal + v_addon;

  select coalesce(a.discount_cents, 0), coalesce(a.tip_cents, 0), coalesce(a.tax_cents, 0), coalesce(a.deposit_cents, 0)
  into v_discount, v_tip, v_tax, v_deposit
  from public.appointments a
  where a.id = p_appointment_id;

  return query
  select
    v_subtotal,
    v_discount,
    v_tip,
    v_tax,
    greatest(v_subtotal - v_discount + v_tip + v_tax, 0),
    least(v_deposit, greatest(v_subtotal - v_discount + v_tax, 0));
end;
$$;

comment on function public.calculate_appointment_totals(uuid) is
  'SECURITY DEFINER. Computes appointment money totals from line-item snapshots.';

create or replace function public.apply_appointment_totals(p_appointment_id uuid)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.appointments;
  v_totals record;
begin
  select * into v_totals from public.calculate_appointment_totals(p_appointment_id);

  update public.appointments a
  set
    subtotal_cents = v_totals.subtotal_cents,
    discount_cents = v_totals.discount_cents,
    tip_cents = v_totals.tip_cents,
    tax_cents = v_totals.tax_cents,
    total_cents = v_totals.total_cents,
    deposit_cents = v_totals.deposit_cents
  where a.id = p_appointment_id
  returning * into v_row;

  return v_row;
end;
$$;

comment on function public.apply_appointment_totals(uuid) is
  'SECURITY DEFINER / service-role intended. Persists calculated totals onto appointments.';

-- -----------------------------------------------------------------------------
-- 1. Checking appointment availability
-- -----------------------------------------------------------------------------

create or replace function public.check_appointment_availability(
  p_staff_profile_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_buffer_before_minutes integer default 0,
  p_buffer_after_minutes integer default 0,
  p_exclude_appointment_id uuid default null
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_range tstzrange;
  v_conflict boolean;
  v_blocked boolean;
begin
  if p_starts_at >= p_ends_at then
    return false;
  end if;

  v_range := tstzrange(
    p_starts_at - make_interval(mins => greatest(p_buffer_before_minutes, 0)),
    p_ends_at + make_interval(mins => greatest(p_buffer_after_minutes, 0)),
    '[)'
  );

  select exists (
    select 1
    from public.appointments a
    where a.staff_profile_id = p_staff_profile_id
      and a.deleted_at is null
      and a.status not in (
        'cancelled_by_client',
        'cancelled_by_business',
        'no_show',
        'refunded'
      )
      and (p_exclude_appointment_id is null or a.id <> p_exclude_appointment_id)
      and a.occupied_range && v_range
  ) into v_conflict;

  if v_conflict then
    return false;
  end if;

  select exists (
    select 1
    from public.blocked_time bt
    where bt.staff_profile_id = p_staff_profile_id
      and tstzrange(bt.starts_at, bt.ends_at, '[)') && v_range
  ) into v_blocked;

  return not v_blocked;
end;
$$;

comment on function public.check_appointment_availability(uuid, timestamptz, timestamptz, integer, integer, uuid) is
  'SECURITY DEFINER. True when staff slot (with buffers) is free of appointments and blocked_time.';

-- -----------------------------------------------------------------------------
-- 5. Calculating staff availability (open slots for a day)
-- -----------------------------------------------------------------------------

create or replace function public.calculate_staff_availability(
  p_staff_profile_id uuid,
  p_day date,
  p_slot_minutes integer default 15
)
returns table (
  slot_start timestamptz,
  slot_end timestamptz,
  is_available boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_studio_id uuid;
  v_tz text;
  v_dow integer;
  v_rule record;
  v_cursor timestamptz;
  v_window_end timestamptz;
  v_local_start timestamptz;
  v_local_end timestamptz;
begin
  if p_slot_minutes <= 0 then
    raise exception 'p_slot_minutes must be > 0';
  end if;

  select sp.studio_id, s.timezone
  into v_studio_id, v_tz
  from public.staff_profiles sp
  join public.studios s on s.id = sp.studio_id
  where sp.id = p_staff_profile_id
    and sp.deleted_at is null;

  if v_studio_id is null then
    return;
  end if;

  v_dow := extract(dow from p_day)::integer;

  for v_rule in
    select sa.start_time, sa.end_time
    from public.staff_availability sa
    where sa.staff_profile_id = p_staff_profile_id
      and sa.day_of_week = v_dow
  loop
    v_local_start := (p_day + v_rule.start_time) at time zone v_tz;
    v_local_end := (p_day + v_rule.end_time) at time zone v_tz;
    v_cursor := v_local_start;

    while v_cursor + make_interval(mins => p_slot_minutes) <= v_local_end loop
      v_window_end := v_cursor + make_interval(mins => p_slot_minutes);
      slot_start := v_cursor;
      slot_end := v_window_end;
      is_available := public.check_appointment_availability(
        p_staff_profile_id,
        v_cursor,
        v_window_end,
        0,
        0,
        null
      );
      return next;
      v_cursor := v_window_end;
    end loop;
  end loop;
end;
$$;

comment on function public.calculate_staff_availability(uuid, date, integer) is
  'SECURITY DEFINER. Returns timezone-aware availability slots for a staff member on a calendar day.';

-- -----------------------------------------------------------------------------
-- 3. Reserving an appointment time atomically
-- -----------------------------------------------------------------------------

create or replace function public.reserve_appointment_time(
  p_studio_id uuid,
  p_client_profile_id uuid,
  p_staff_profile_id uuid,
  p_starts_at timestamptz,
  p_ends_at timestamptz,
  p_timezone text,
  p_buffer_before_minutes integer default 0,
  p_buffer_after_minutes integer default 0,
  p_deposit_cents integer default 0,
  p_hold_minutes integer default 15,
  p_created_by uuid default auth.uid(),
  p_location_id uuid default null
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
  v_status public.appointment_status;
begin
  if not public.check_appointment_availability(
    p_staff_profile_id,
    p_starts_at,
    p_ends_at,
    p_buffer_before_minutes,
    p_buffer_after_minutes,
    null
  ) then
    raise exception 'Selected time is no longer available'
      using errcode = 'check_violation';
  end if;

  v_status := case
    when coalesce(p_deposit_cents, 0) > 0 then 'awaiting_deposit'::public.appointment_status
    else 'pending'::public.appointment_status
  end;

  insert into public.appointments (
    studio_id,
    location_id,
    client_profile_id,
    staff_profile_id,
    status,
    starts_at,
    ends_at,
    buffer_before_minutes,
    buffer_after_minutes,
    timezone,
    deposit_cents,
    hold_expires_at,
    hold_status,
    created_by
  ) values (
    p_studio_id,
    p_location_id,
    p_client_profile_id,
    p_staff_profile_id,
    v_status,
    p_starts_at,
    p_ends_at,
    coalesce(p_buffer_before_minutes, 0),
    coalesce(p_buffer_after_minutes, 0),
    p_timezone,
    coalesce(p_deposit_cents, 0),
    timezone('utc', now()) + make_interval(mins => greatest(coalesce(p_hold_minutes, 15), 1)),
    'active',
    p_created_by
  )
  returning * into v_appt;

  insert into public.appointment_status_history (
    appointment_id, from_status, to_status, changed_by, reason
  ) values (
    v_appt.id, null, v_appt.status, p_created_by, 'reservation_created'
  );

  return v_appt;
exception
  when exclusion_violation then
    raise exception 'Selected time is no longer available'
      using errcode = 'check_violation';
end;
$$;

comment on function public.reserve_appointment_time is
  'SECURITY DEFINER / service-role intended. Atomically reserves a slot; relies on EXCLUDE constraint for double-booking protection.';

-- -----------------------------------------------------------------------------
-- 4. Marking expired booking holds
-- -----------------------------------------------------------------------------

create or replace function public.mark_expired_booking_holds(p_limit integer default 500)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
begin
  with expired as (
    select a.id
    from public.appointments a
    where a.hold_status = 'active'
      and a.hold_expires_at is not null
      and a.hold_expires_at < timezone('utc', now())
      and a.status in ('pending', 'awaiting_deposit')
      and a.deleted_at is null
    order by a.hold_expires_at
    limit greatest(p_limit, 1)
    for update skip locked
  ),
  updated as (
    update public.appointments a
    set
      status = 'cancelled_by_business',
      hold_status = 'expired',
      deleted_at = coalesce(a.deleted_at, timezone('utc', now()))
    from expired e
    where a.id = e.id
    returning a.id, a.status
  )
  insert into public.appointment_status_history (
    appointment_id, from_status, to_status, reason
  )
  select u.id, 'pending', u.status, 'hold_expired'
  from updated u;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

comment on function public.mark_expired_booking_holds(integer) is
  'SECURITY DEFINER / service-role or cron only. Expires unpaid booking holds.';

-- -----------------------------------------------------------------------------
-- 6. Calculating studio revenue summaries
-- -----------------------------------------------------------------------------

create or replace function public.calculate_studio_revenue_summary(
  p_studio_id uuid,
  p_from timestamptz,
  p_to timestamptz
)
returns table (
  gross_cents bigint,
  refunds_cents bigint,
  tips_cents bigint,
  application_fees_cents bigint,
  net_cents bigint,
  appointment_count bigint,
  completed_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with tx as (
    select
      coalesce(sum(case when t.amount_cents > 0 then t.amount_cents else 0 end), 0) as gross,
      coalesce(sum(t.application_fee_cents), 0) as fees,
      coalesce(sum(t.net_cents), 0) as net
    from public.transactions t
    where t.studio_id = p_studio_id
      and t.status = 'succeeded'
      and t.processed_at >= p_from
      and t.processed_at < p_to
  ),
  rf as (
    select coalesce(sum(r.amount_cents), 0) as refunds
    from public.refunds r
    where r.studio_id = p_studio_id
      and r.status in ('succeeded', 'partially_refunded')
      and r.created_at >= p_from
      and r.created_at < p_to
  ),
  tip as (
    select coalesce(sum(tp.amount_cents), 0) as tips
    from public.tips tp
    where tp.studio_id = p_studio_id
      and tp.status = 'succeeded'
      and tp.created_at >= p_from
      and tp.created_at < p_to
  ),
  ap as (
    select
      count(*) filter (where a.deleted_at is null) as total,
      count(*) filter (where a.status = 'completed' and a.deleted_at is null) as completed
    from public.appointments a
    where a.studio_id = p_studio_id
      and a.starts_at >= p_from
      and a.starts_at < p_to
  )
  select
    tx.gross::bigint,
    rf.refunds::bigint,
    tip.tips::bigint,
    tx.fees::bigint,
    (tx.net - rf.refunds)::bigint,
    ap.total::bigint,
    ap.completed::bigint
  from tx, rf, tip, ap;
$$;

comment on function public.calculate_studio_revenue_summary(uuid, timestamptz, timestamptz) is
  'SECURITY DEFINER. Studio revenue rollup for a UTC time window.';

-- -----------------------------------------------------------------------------
-- 7. Updating updated_at timestamps — already provided by set_updated_at()
-- -----------------------------------------------------------------------------

comment on function public.set_updated_at() is
  'Trigger helper (requirement #7): stamps updated_at = timezone(''utc'', now()) on UPDATE.';
