-- =============================================================================
-- Blendr Migration 010: Enhanced availability + hold release helpers
-- =============================================================================

-- Release an active booking hold (soft-cancel, free the slot)
create or replace function public.release_booking_hold(
  p_appointment_id uuid,
  p_released_by uuid default auth.uid(),
  p_reason text default 'hold_released'
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
  v_from public.appointment_status;
begin
  select * into v_appt
  from public.appointments
  where id = p_appointment_id
    and deleted_at is null
  for update;

  if not found then
    raise exception 'Appointment not found';
  end if;

  if v_appt.hold_status is distinct from 'active' then
    return v_appt;
  end if;

  if v_appt.status not in ('pending', 'awaiting_deposit') then
    raise exception 'Only pending holds can be released';
  end if;

  v_from := v_appt.status;

  update public.appointments
  set
    status = 'cancelled_by_business',
    hold_status = 'released',
    deleted_at = coalesce(deleted_at, timezone('utc', now()))
  where id = p_appointment_id
  returning * into v_appt;

  insert into public.appointment_status_history (
    appointment_id, from_status, to_status, changed_by, reason
  ) values (
    v_appt.id, v_from, v_appt.status, p_released_by, coalesce(p_reason, 'hold_released')
  );

  return v_appt;
end;
$$;

comment on function public.release_booking_hold is
  'SECURITY DEFINER. Releases an active booking hold and frees the occupied range.';

-- Confirm appointment after trusted server-side payment verification
create or replace function public.confirm_appointment_payment(
  p_appointment_id uuid,
  p_changed_by uuid default null,
  p_reason text default 'payment_confirmed'
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_appt public.appointments;
  v_from public.appointment_status;
begin
  select * into v_appt
  from public.appointments
  where id = p_appointment_id
    and deleted_at is null
  for update;

  if not found then
    raise exception 'Appointment not found';
  end if;

  if v_appt.status not in ('pending', 'awaiting_deposit') then
    return v_appt;
  end if;

  v_from := v_appt.status;

  update public.appointments
  set
    status = 'confirmed',
    hold_status = case
      when hold_status = 'active' then 'converted'::public.hold_status
      else hold_status
    end
  where id = p_appointment_id
  returning * into v_appt;

  insert into public.appointment_status_history (
    appointment_id, from_status, to_status, changed_by, reason
  ) values (
    v_appt.id, v_from, 'confirmed', p_changed_by, coalesce(p_reason, 'payment_confirmed')
  );

  return v_appt;
end;
$$;

revoke all on function public.release_booking_hold(uuid, uuid, text) from public;
revoke all on function public.confirm_appointment_payment(uuid, uuid, text) from public;
grant execute on function public.release_booking_hold(uuid, uuid, text) to authenticated, service_role;
grant execute on function public.confirm_appointment_payment(uuid, uuid, text) to service_role;
