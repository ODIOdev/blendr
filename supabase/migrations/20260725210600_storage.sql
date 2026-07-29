-- =============================================================================
-- Blendr Migration 007: Storage buckets + policies
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif']),
  ('studio-images', 'studio-images', true, 10485760, array['image/jpeg','image/png','image/webp','image/gif']),
  ('portfolios', 'portfolios', true, 15728640, array['image/jpeg','image/png','image/webp','image/gif']),
  ('message-attachments', 'message-attachments', false, 20971520, array[
    'image/jpeg','image/png','image/webp','application/pdf','text/plain'
  ]),
  ('verification-documents', 'verification-documents', false, 20971520, array[
    'image/jpeg','image/png','application/pdf'
  ])
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- avatars: users manage own folder {user_id}/*
create policy avatars_public_read
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy avatars_owner_insert
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy avatars_owner_update
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy avatars_owner_delete
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- studio-images: path {studio_id}/* — public read, studio admins write
create policy studio_images_public_read
  on storage.objects for select
  using (bucket_id = 'studio-images');

create policy studio_images_member_write
  on storage.objects for insert
  with check (
    bucket_id = 'studio-images'
    and (
      public.is_platform_admin()
      or public.has_studio_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','admin']::public.studio_member_role[]
      )
    )
  );

create policy studio_images_member_update
  on storage.objects for update
  using (
    bucket_id = 'studio-images'
    and (
      public.is_platform_admin()
      or public.has_studio_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','admin']::public.studio_member_role[]
      )
    )
  )
  with check (
    bucket_id = 'studio-images'
    and (
      public.is_platform_admin()
      or public.has_studio_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','admin']::public.studio_member_role[]
      )
    )
  );

create policy studio_images_member_delete
  on storage.objects for delete
  using (
    bucket_id = 'studio-images'
    and (
      public.is_platform_admin()
      or public.has_studio_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','admin']::public.studio_member_role[]
      )
    )
  );

-- portfolios: path {studio_id}/*
create policy portfolios_public_read
  on storage.objects for select
  using (bucket_id = 'portfolios');

create policy portfolios_member_write
  on storage.objects for insert
  with check (
    bucket_id = 'portfolios'
    and (
      public.is_platform_admin()
      or public.has_studio_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','admin','staff']::public.studio_member_role[]
      )
    )
  );

create policy portfolios_member_update
  on storage.objects for update
  using (
    bucket_id = 'portfolios'
    and (
      public.is_platform_admin()
      or public.has_studio_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','admin','staff']::public.studio_member_role[]
      )
    )
  )
  with check (
    bucket_id = 'portfolios'
    and (
      public.is_platform_admin()
      or public.has_studio_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','admin','staff']::public.studio_member_role[]
      )
    )
  );

create policy portfolios_member_delete
  on storage.objects for delete
  using (
    bucket_id = 'portfolios'
    and (
      public.is_platform_admin()
      or public.has_studio_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','admin','staff']::public.studio_member_role[]
      )
    )
  );

-- message-attachments: private — conversation members only via path {conversation_id}/*
create policy message_attachments_member_read
  on storage.objects for select
  using (
    bucket_id = 'message-attachments'
    and (
      public.is_platform_admin()
      or exists (
        select 1
        from public.conversation_members cm
        where cm.profile_id = auth.uid()
          and cm.conversation_id::text = (storage.foldername(name))[1]
      )
    )
  );

create policy message_attachments_member_insert
  on storage.objects for insert
  with check (
    bucket_id = 'message-attachments'
    and exists (
      select 1
      from public.conversation_members cm
      where cm.profile_id = auth.uid()
        and cm.conversation_id::text = (storage.foldername(name))[1]
    )
  );

create policy message_attachments_member_delete
  on storage.objects for delete
  using (
    bucket_id = 'message-attachments'
    and (
      public.is_platform_admin()
      or exists (
        select 1
        from public.conversation_members cm
        where cm.profile_id = auth.uid()
          and cm.conversation_id::text = (storage.foldername(name))[1]
      )
    )
  );

-- verification-documents: private — owner folder or platform admin
create policy verification_docs_owner_read
  on storage.objects for select
  using (
    bucket_id = 'verification-documents'
    and (
      public.is_platform_admin()
      or auth.uid()::text = (storage.foldername(name))[1]
    )
  );

create policy verification_docs_owner_insert
  on storage.objects for insert
  with check (
    bucket_id = 'verification-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy verification_docs_owner_delete
  on storage.objects for delete
  using (
    bucket_id = 'verification-documents'
    and (
      public.is_platform_admin()
      or auth.uid()::text = (storage.foldername(name))[1]
    )
  );

comment on schema storage is
  'Blendr buckets: avatars, studio-images, portfolios (public read); message-attachments, verification-documents (private).';
