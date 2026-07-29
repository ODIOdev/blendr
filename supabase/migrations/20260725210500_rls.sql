-- =============================================================================
-- Blendr Migration 006: Row Level Security policies
-- =============================================================================
-- Convention:
--   - Authenticated clients use anon/authenticated JWT.
--   - Platform admin access for sensitive tables is primarily via service role.
--   - SECURITY DEFINER helpers: is_platform_admin, is_studio_member, has_studio_role.
--   - Service-role-only tables are denied for authenticated/anon (no policies or
--     explicit deny comments). Webhooks & cron must use service role.
-- =============================================================================

-- Enable RLS on all domain tables
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','user_roles','role_permissions','audit_logs',
    'studios','studio_members','studio_locations','studio_hours','studio_settings',
    'studio_images','studio_categories','studio_category_links',
    'staff_profiles','staff_services','staff_locations','staff_availability',
    'staff_breaks','blocked_time','staff_invites',
    'service_categories','services','service_addons','service_variants','service_images',
    'client_profiles','client_notes','client_tags','studio_clients','studio_client_tags','favorites',
    'appointments','appointment_services','appointment_service_addons',
    'appointment_status_history','appointment_reschedule_requests','appointment_cancellations',
    'waitlist_entries','recurring_booking_rules',
    'payment_customers','connected_accounts','payment_intents','transactions',
    'tips','refunds','payouts','invoices','platform_fees',
    'conversations','conversation_members','messages','message_attachments',
    'notifications','notification_preferences','email_logs','sms_logs',
    'reviews','review_responses','review_reports',
    'discount_codes','promotions','gift_cards','loyalty_accounts','loyalty_transactions',
    'subscription_plans','studio_subscriptions','subscription_usage',
    'media_assets','portfolio_items',
    'webhook_events','idempotency_keys','feature_flags'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------

create policy profiles_select_self_or_admin
  on public.profiles for select
  using (
    id = auth.uid()
    or public.is_platform_admin()
    or exists (
      select 1 from public.studio_members sm
      where sm.user_id = profiles.id
        and sm.status = 'active'
        and public.is_studio_member(sm.studio_id)
    )
  );

create policy profiles_update_self
  on public.profiles for update
  using (id = auth.uid() or public.is_platform_admin())
  with check (id = auth.uid() or public.is_platform_admin());

-- inserts handled by trigger / service role
comment on table public.profiles is
  'Profile rows are created by handle_new_user() (security definer). Direct inserts: service role only.';

-- -----------------------------------------------------------------------------
-- user_roles / role_permissions / audit_logs
-- -----------------------------------------------------------------------------

create policy user_roles_select_self_or_admin
  on public.user_roles for select
  using (user_id = auth.uid() or public.is_platform_admin());

create policy user_roles_write_platform_admin
  on public.user_roles for all
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy role_permissions_select_authenticated
  on public.role_permissions for select
  to authenticated
  using (true);

create policy role_permissions_write_platform_admin
  on public.role_permissions for all
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy audit_logs_select_platform_or_studio_owner
  on public.audit_logs for select
  using (
    public.is_platform_admin()
    or (studio_id is not null and public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]))
  );

create policy audit_logs_insert_authenticated
  on public.audit_logs for insert
  with check (actor_id = auth.uid() or public.is_platform_admin());

comment on table public.audit_logs is
  'Writes typically via service role for system events; authenticated may insert own actor_id rows.';

-- -----------------------------------------------------------------------------
-- studios + public catalog
-- -----------------------------------------------------------------------------

create policy studios_select_published_or_member
  on public.studios for select
  using (
    (is_published and deleted_at is null)
    or public.is_studio_member(id)
    or public.is_platform_admin()
    or owner_id = auth.uid()
  );

create policy studios_insert_owner
  on public.studios for insert
  with check (owner_id = auth.uid() or public.is_platform_admin());

create policy studios_update_admin
  on public.studios for update
  using (
    public.has_studio_role(id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  )
  with check (
    public.has_studio_role(id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

create policy studio_members_select
  on public.studio_members for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or user_id = auth.uid()
    or exists (
      select 1 from public.studios s
      where s.id = studio_id and s.is_published and s.deleted_at is null
    )
  );

create policy studio_members_manage
  on public.studio_members for all
  using (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  )
  with check (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

create policy studio_locations_select
  on public.studio_locations for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or exists (select 1 from public.studios s where s.id = studio_id and s.is_published and s.deleted_at is null)
  );

create policy studio_locations_manage
  on public.studio_locations for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy studio_hours_select
  on public.studio_hours for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or exists (select 1 from public.studios s where s.id = studio_id and s.is_published and s.deleted_at is null)
  );

create policy studio_hours_manage
  on public.studio_hours for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy studio_settings_select_member
  on public.studio_settings for select
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

create policy studio_settings_manage
  on public.studio_settings for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy studio_images_select
  on public.studio_images for select
  using (
    deleted_at is null and (
      public.is_studio_member(studio_id)
      or public.is_platform_admin()
      or exists (select 1 from public.studios s where s.id = studio_id and s.is_published)
    )
  );

create policy studio_images_manage
  on public.studio_images for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy studio_categories_select_all
  on public.studio_categories for select
  using (true);

create policy studio_categories_manage_admin
  on public.studio_categories for all
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy studio_category_links_select
  on public.studio_category_links for select
  using (true);

create policy studio_category_links_manage
  on public.studio_category_links for all
  using (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  )
  with check (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

-- -----------------------------------------------------------------------------
-- staff + services (public read for published studios)
-- -----------------------------------------------------------------------------

create policy staff_profiles_select
  on public.staff_profiles for select
  using (
    deleted_at is null and (
      public.is_studio_member(studio_id)
      or public.is_platform_admin()
      or (is_bookable and exists (
        select 1 from public.studios s where s.id = studio_id and s.is_published and s.deleted_at is null
      ))
    )
  );

create policy staff_profiles_manage
  on public.staff_profiles for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy staff_services_select
  on public.staff_services for select
  using (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (
          public.is_studio_member(sp.studio_id)
          or public.is_platform_admin()
          or exists (select 1 from public.studios s where s.id = sp.studio_id and s.is_published)
        )
    )
  );

create policy staff_services_manage
  on public.staff_services for all
  using (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (public.has_studio_role(sp.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  )
  with check (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (public.has_studio_role(sp.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  );

create policy staff_locations_select
  on public.staff_locations for select
  using (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (public.is_studio_member(sp.studio_id) or public.is_platform_admin()
          or exists (select 1 from public.studios s where s.id = sp.studio_id and s.is_published))
    )
  );

create policy staff_locations_manage
  on public.staff_locations for all
  using (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (public.has_studio_role(sp.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  )
  with check (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (public.has_studio_role(sp.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  );

create policy staff_availability_select
  on public.staff_availability for select
  using (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (public.is_studio_member(sp.studio_id) or public.is_platform_admin()
          or exists (select 1 from public.studios s where s.id = sp.studio_id and s.is_published))
    )
  );

create policy staff_availability_manage
  on public.staff_availability for all
  using (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (
          sp.user_id = auth.uid()
          or public.has_studio_role(sp.studio_id, array['owner','admin']::public.studio_member_role[])
          or public.is_platform_admin()
        )
    )
  )
  with check (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (
          sp.user_id = auth.uid()
          or public.has_studio_role(sp.studio_id, array['owner','admin']::public.studio_member_role[])
          or public.is_platform_admin()
        )
    )
  );

create policy staff_breaks_select
  on public.staff_breaks for select
  using (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (public.is_studio_member(sp.studio_id) or public.is_platform_admin())
    )
  );

create policy staff_breaks_manage
  on public.staff_breaks for all
  using (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (
          sp.user_id = auth.uid()
          or public.has_studio_role(sp.studio_id, array['owner','admin']::public.studio_member_role[])
          or public.is_platform_admin()
        )
    )
  )
  with check (
    exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id
        and (
          sp.user_id = auth.uid()
          or public.has_studio_role(sp.studio_id, array['owner','admin']::public.studio_member_role[])
          or public.is_platform_admin()
        )
    )
  );

create policy blocked_time_select
  on public.blocked_time for select
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

create policy blocked_time_manage
  on public.blocked_time for all
  using (public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin());

create policy staff_invites_select
  on public.staff_invites for select
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy staff_invites_manage
  on public.staff_invites for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy services_select
  on public.services for select
  using (
    deleted_at is null and (
      public.is_studio_member(studio_id)
      or public.is_platform_admin()
      or (is_active and is_bookable_online and exists (
        select 1 from public.studios s where s.id = studio_id and s.is_published and s.deleted_at is null
      ))
    )
  );

create policy services_manage
  on public.services for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy service_categories_select
  on public.service_categories for select
  using (
    deleted_at is null and (
      public.is_studio_member(studio_id)
      or public.is_platform_admin()
      or exists (select 1 from public.studios s where s.id = studio_id and s.is_published)
    )
  );

create policy service_categories_manage
  on public.service_categories for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy service_addons_select
  on public.service_addons for select
  using (
    deleted_at is null and (
      public.is_studio_member(studio_id)
      or public.is_platform_admin()
      or (is_active and exists (select 1 from public.studios s where s.id = studio_id and s.is_published))
    )
  );

create policy service_addons_manage
  on public.service_addons for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy service_variants_select
  on public.service_variants for select
  using (
    deleted_at is null and exists (
      select 1 from public.services svc
      where svc.id = service_id
        and (
          public.is_studio_member(svc.studio_id)
          or public.is_platform_admin()
          or (svc.is_active and exists (select 1 from public.studios s where s.id = svc.studio_id and s.is_published))
        )
    )
  );

create policy service_variants_manage
  on public.service_variants for all
  using (
    exists (
      select 1 from public.services svc
      where svc.id = service_id
        and (public.has_studio_role(svc.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  )
  with check (
    exists (
      select 1 from public.services svc
      where svc.id = service_id
        and (public.has_studio_role(svc.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  );

create policy service_images_select
  on public.service_images for select
  using (
    deleted_at is null and exists (
      select 1 from public.services svc
      where svc.id = service_id
        and (
          public.is_studio_member(svc.studio_id)
          or public.is_platform_admin()
          or exists (select 1 from public.studios s where s.id = svc.studio_id and s.is_published)
        )
    )
  );

create policy service_images_manage
  on public.service_images for all
  using (
    exists (
      select 1 from public.services svc
      where svc.id = service_id
        and (public.has_studio_role(svc.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  )
  with check (
    exists (
      select 1 from public.services svc
      where svc.id = service_id
        and (public.has_studio_role(svc.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  );

-- -----------------------------------------------------------------------------
-- clients
-- -----------------------------------------------------------------------------

create policy client_profiles_select
  on public.client_profiles for select
  using (
    user_id = auth.uid()
    or public.is_platform_admin()
    or exists (
      select 1 from public.studio_clients sc
      where sc.client_profile_id = client_profiles.id
        and public.is_studio_member(sc.studio_id)
    )
  );

create policy client_profiles_update_self
  on public.client_profiles for update
  using (user_id = auth.uid() or public.is_platform_admin())
  with check (user_id = auth.uid() or public.is_platform_admin());

create policy client_profiles_insert
  on public.client_profiles for insert
  with check (user_id = auth.uid() or public.is_platform_admin() or auth.uid() is not null);

create policy studio_clients_select
  on public.studio_clients for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or exists (
      select 1 from public.client_profiles cp
      where cp.id = client_profile_id and cp.user_id = auth.uid()
    )
  );

create policy studio_clients_manage
  on public.studio_clients for all
  using (public.has_studio_role(studio_id, array['owner','admin','staff','receptionist']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin','staff','receptionist']::public.studio_member_role[]) or public.is_platform_admin());

create policy client_notes_select
  on public.client_notes for select
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

create policy client_notes_manage
  on public.client_notes for all
  using (public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin());

create policy client_tags_select
  on public.client_tags for select
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

create policy client_tags_manage
  on public.client_tags for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy studio_client_tags_select
  on public.studio_client_tags for select
  using (
    exists (
      select 1 from public.studio_clients sc
      where sc.id = studio_client_id
        and (public.is_studio_member(sc.studio_id) or public.is_platform_admin())
    )
  );

create policy studio_client_tags_manage
  on public.studio_client_tags for all
  using (
    exists (
      select 1 from public.studio_clients sc
      where sc.id = studio_client_id
        and (public.has_studio_role(sc.studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin())
    )
  )
  with check (
    exists (
      select 1 from public.studio_clients sc
      where sc.id = studio_client_id
        and (public.has_studio_role(sc.studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin())
    )
  );

create policy favorites_own
  on public.favorites for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- appointments
-- -----------------------------------------------------------------------------

create policy appointments_select
  on public.appointments for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or public.owns_client_profile(client_profile_id)
    or exists (
      select 1 from public.staff_profiles sp
      where sp.id = staff_profile_id and sp.user_id = auth.uid()
    )
  );

create policy appointments_manage_studio
  on public.appointments for all
  using (
    public.has_studio_role(studio_id, array['owner','admin','staff','receptionist']::public.studio_member_role[])
    or public.is_platform_admin()
  )
  with check (
    public.has_studio_role(studio_id, array['owner','admin','staff','receptionist']::public.studio_member_role[])
    or public.is_platform_admin()
  );

comment on table public.appointments is
  'Client booking inserts should go through reserve_appointment_time() (security definer) or service-role server actions. Direct client INSERT policies intentionally omitted.';

create policy appointment_services_select
  on public.appointment_services for select
  using (
    exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and (
          public.is_studio_member(a.studio_id)
          or public.is_platform_admin()
          or public.owns_client_profile(a.client_profile_id)
        )
    )
  );

create policy appointment_services_manage
  on public.appointment_services for all
  using (
    exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and (public.has_studio_role(a.studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin())
    )
  )
  with check (
    exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and (public.has_studio_role(a.studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin())
    )
  );

create policy appointment_service_addons_select
  on public.appointment_service_addons for select
  using (
    exists (
      select 1
      from public.appointment_services aps
      join public.appointments a on a.id = aps.appointment_id
      where aps.id = appointment_service_id
        and (
          public.is_studio_member(a.studio_id)
          or public.is_platform_admin()
          or public.owns_client_profile(a.client_profile_id)
        )
    )
  );

create policy appointment_status_history_select
  on public.appointment_status_history for select
  using (
    exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and (
          public.is_studio_member(a.studio_id)
          or public.is_platform_admin()
          or public.owns_client_profile(a.client_profile_id)
        )
    )
  );

create policy appointment_reschedule_select
  on public.appointment_reschedule_requests for select
  using (
    exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and (
          public.is_studio_member(a.studio_id)
          or public.is_platform_admin()
          or public.owns_client_profile(a.client_profile_id)
        )
    )
  );

create policy appointment_reschedule_insert_client_or_staff
  on public.appointment_reschedule_requests for insert
  with check (
    exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and (
          public.owns_client_profile(a.client_profile_id)
          or public.is_studio_member(a.studio_id)
          or public.is_platform_admin()
        )
    )
  );

create policy appointment_cancellations_select
  on public.appointment_cancellations for select
  using (
    exists (
      select 1 from public.appointments a
      where a.id = appointment_id
        and (
          public.is_studio_member(a.studio_id)
          or public.is_platform_admin()
          or public.owns_client_profile(a.client_profile_id)
        )
    )
  );

create policy waitlist_select
  on public.waitlist_entries for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or public.owns_client_profile(client_profile_id)
  );

create policy waitlist_manage
  on public.waitlist_entries for all
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or public.owns_client_profile(client_profile_id)
  )
  with check (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or public.owns_client_profile(client_profile_id)
  );

create policy recurring_select
  on public.recurring_booking_rules for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or public.owns_client_profile(client_profile_id)
  );

create policy recurring_manage
  on public.recurring_booking_rules for all
  using (public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin());

-- -----------------------------------------------------------------------------
-- payments — read limited; writes service-role / webhook only
-- -----------------------------------------------------------------------------

create policy payment_customers_select
  on public.payment_customers for select
  using (
    profile_id = auth.uid()
    or public.is_platform_admin()
    or exists (
      select 1 from public.client_profiles cp
      where cp.id = client_profile_id and cp.user_id = auth.uid()
    )
  );

comment on table public.payment_customers is
  'INSERT/UPDATE/DELETE: service role only (Stripe customer sync).';

create policy connected_accounts_select
  on public.connected_accounts for select
  using (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

comment on table public.connected_accounts is
  'INSERT/UPDATE/DELETE: service role only (Stripe Connect sync / webhooks).';

create policy payment_intents_select
  on public.payment_intents for select
  using (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
    or exists (
      select 1 from public.appointments a
      where a.id = appointment_id and public.owns_client_profile(a.client_profile_id)
    )
  );

comment on table public.payment_intents is
  'INSERT/UPDATE/DELETE: service role only (Checkout + webhooks are authoritative).';

create policy transactions_select
  on public.transactions for select
  using (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

comment on table public.transactions is 'Writes: service role only (Stripe webhooks).';

create policy tips_select
  on public.tips for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or exists (
      select 1 from public.appointments a
      where a.id = appointment_id and public.owns_client_profile(a.client_profile_id)
    )
  );

comment on table public.tips is 'Writes: service role / server actions using service role.';

create policy refunds_select
  on public.refunds for select
  using (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

comment on table public.refunds is 'Writes: service role only.';

create policy payouts_select
  on public.payouts for select
  using (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

comment on table public.payouts is 'Writes: service role only.';

create policy invoices_select
  on public.invoices for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or public.owns_client_profile(client_profile_id)
  );

create policy invoices_manage
  on public.invoices for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy platform_fees_select_admin
  on public.platform_fees for select
  using (public.is_platform_admin());

create policy platform_fees_manage_admin
  on public.platform_fees for all
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- -----------------------------------------------------------------------------
-- communication
-- -----------------------------------------------------------------------------

create policy conversations_select
  on public.conversations for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = conversations.id and cm.profile_id = auth.uid()
    )
  );

create policy conversations_manage_member
  on public.conversations for all
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = conversations.id and cm.profile_id = auth.uid()
    )
  )
  with check (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
  );

create policy conversation_members_select
  on public.conversation_members for select
  using (
    profile_id = auth.uid()
    or public.is_platform_admin()
    or exists (
      select 1 from public.conversations c
      where c.id = conversation_id and public.is_studio_member(c.studio_id)
    )
  );

create policy messages_select
  on public.messages for select
  using (
    exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = messages.conversation_id
        and cm.profile_id = auth.uid()
    )
    or public.is_platform_admin()
  );

create policy messages_insert_member
  on public.messages for insert
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.conversation_members cm
      where cm.conversation_id = messages.conversation_id
        and cm.profile_id = auth.uid()
    )
  );

create policy message_attachments_select
  on public.message_attachments for select
  using (
    exists (
      select 1
      from public.messages m
      join public.conversation_members cm on cm.conversation_id = m.conversation_id
      where m.id = message_id and cm.profile_id = auth.uid()
    )
    or public.is_platform_admin()
  );

create policy notifications_own
  on public.notifications for all
  using (recipient_id = auth.uid() or public.is_platform_admin())
  with check (recipient_id = auth.uid() or public.is_platform_admin());

create policy notification_preferences_own
  on public.notification_preferences for all
  using (profile_id = auth.uid() or public.is_platform_admin())
  with check (profile_id = auth.uid() or public.is_platform_admin());

comment on table public.email_logs is 'Service-role only. No authenticated policies.';
comment on table public.sms_logs is 'Service-role only. No authenticated policies.';

-- -----------------------------------------------------------------------------
-- reputation / marketing / subscriptions / files / system
-- -----------------------------------------------------------------------------

create policy reviews_select
  on public.reviews for select
  using (
    (status = 'published' and deleted_at is null)
    or public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or public.owns_client_profile(client_profile_id)
  );

create policy reviews_insert_own
  on public.reviews for insert
  with check (public.owns_client_profile(client_profile_id) or public.is_platform_admin());

create policy reviews_update_own_or_studio
  on public.reviews for update
  using (
    public.owns_client_profile(client_profile_id)
    or public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  )
  with check (
    public.owns_client_profile(client_profile_id)
    or public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

create policy review_responses_select
  on public.review_responses for select
  using (
    exists (
      select 1 from public.reviews r
      where r.id = review_id
        and (
          r.status = 'published'
          or public.is_studio_member(r.studio_id)
          or public.is_platform_admin()
        )
    )
  );

create policy review_responses_manage
  on public.review_responses for all
  using (
    exists (
      select 1 from public.reviews r
      where r.id = review_id
        and (public.has_studio_role(r.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  )
  with check (
    exists (
      select 1 from public.reviews r
      where r.id = review_id
        and (public.has_studio_role(r.studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
    )
  );

create policy review_reports_insert
  on public.review_reports for insert
  with check (reporter_id = auth.uid() or public.is_platform_admin());

create policy review_reports_select_admin
  on public.review_reports for select
  using (public.is_platform_admin() or reporter_id = auth.uid());

create policy discount_codes_select
  on public.discount_codes for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or (is_active and exists (select 1 from public.studios s where s.id = studio_id and s.is_published))
  );

create policy discount_codes_manage
  on public.discount_codes for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy promotions_select
  on public.promotions for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or (is_active and exists (select 1 from public.studios s where s.id = studio_id and s.is_published))
  );

create policy promotions_manage
  on public.promotions for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy gift_cards_select
  on public.gift_cards for select
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

create policy gift_cards_manage
  on public.gift_cards for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy loyalty_accounts_select
  on public.loyalty_accounts for select
  using (
    public.is_studio_member(studio_id)
    or public.is_platform_admin()
    or public.owns_client_profile(client_profile_id)
  );

create policy loyalty_accounts_manage
  on public.loyalty_accounts for all
  using (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[]) or public.is_platform_admin());

create policy loyalty_transactions_select
  on public.loyalty_transactions for select
  using (
    exists (
      select 1 from public.loyalty_accounts la
      where la.id = loyalty_account_id
        and (
          public.is_studio_member(la.studio_id)
          or public.is_platform_admin()
          or public.owns_client_profile(la.client_profile_id)
        )
    )
  );

create policy subscription_plans_select
  on public.subscription_plans for select
  using (is_active or public.is_platform_admin());

create policy subscription_plans_manage
  on public.subscription_plans for all
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy studio_subscriptions_select
  on public.studio_subscriptions for select
  using (
    public.has_studio_role(studio_id, array['owner','admin']::public.studio_member_role[])
    or public.is_platform_admin()
  );

comment on table public.studio_subscriptions is 'Writes: service role (Stripe Billing webhooks).';

create policy subscription_usage_select
  on public.subscription_usage for select
  using (
    exists (
      select 1 from public.studio_subscriptions ss
      where ss.id = studio_subscription_id
        and (
          public.has_studio_role(ss.studio_id, array['owner','admin']::public.studio_member_role[])
          or public.is_platform_admin()
        )
    )
  );

create policy media_assets_select
  on public.media_assets for select
  using (
    deleted_at is null and (
      owner_id = auth.uid()
      or public.is_platform_admin()
      or (studio_id is not null and public.is_studio_member(studio_id))
    )
  );

create policy media_assets_manage
  on public.media_assets for all
  using (
    owner_id = auth.uid()
    or public.is_platform_admin()
    or (studio_id is not null and public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]))
  )
  with check (
    owner_id = auth.uid()
    or public.is_platform_admin()
    or (studio_id is not null and public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]))
  );

create policy portfolio_items_select
  on public.portfolio_items for select
  using (
    deleted_at is null and (
      is_public
      or public.is_studio_member(studio_id)
      or public.is_platform_admin()
    )
  );

create policy portfolio_items_manage
  on public.portfolio_items for all
  using (public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin())
  with check (public.has_studio_role(studio_id, array['owner','admin','staff']::public.studio_member_role[]) or public.is_platform_admin());

create policy feature_flags_select
  on public.feature_flags for select
  to authenticated
  using (true);

create policy feature_flags_manage
  on public.feature_flags for all
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

comment on table public.webhook_events is 'SERVICE ROLE ONLY. No authenticated policies. Stripe/provider webhooks.';
comment on table public.idempotency_keys is 'SERVICE ROLE ONLY. No authenticated policies. Server action dedupe.';
