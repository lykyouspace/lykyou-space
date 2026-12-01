insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-media', 'profile-media', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "profile_media_beta_members_read" on storage.objects;
drop policy if exists "profile_media_owner_upload" on storage.objects;
drop policy if exists "profile_media_owner_update" on storage.objects;
drop policy if exists "profile_media_owner_delete" on storage.objects;

create policy "profile_media_beta_members_read"
on storage.objects for select to authenticated
using (bucket_id = 'profile-media' and (select private.has_private_beta_site_access()));

create policy "profile_media_owner_upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'profile-media'
  and (select private.has_private_beta_site_access())
  and (
    (storage.foldername(name))[2] = (select auth.uid())::text
    or (select public.is_owner())
  )
);

create policy "profile_media_owner_update"
on storage.objects for update to authenticated
using (
  bucket_id = 'profile-media'
  and (select private.has_private_beta_site_access())
  and (
    (storage.foldername(name))[2] = (select auth.uid())::text
    or (select public.is_owner())
  )
)
with check (
  bucket_id = 'profile-media'
  and (select private.has_private_beta_site_access())
  and (
    (storage.foldername(name))[2] = (select auth.uid())::text
    or (select public.is_owner())
  )
);

create policy "profile_media_owner_delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'profile-media'
  and (select private.has_private_beta_site_access())
  and (
    (storage.foldername(name))[2] = (select auth.uid())::text
    or (select public.is_owner())
  )
);