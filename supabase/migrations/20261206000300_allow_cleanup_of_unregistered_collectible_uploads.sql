drop policy if exists collectible_photo_delete_own_pending on storage.objects;
create policy collectible_photo_delete_own_pending on storage.objects
for delete to authenticated
using (
  bucket_id='collectible-photos'
  and (storage.foldername(name))[1]='submissions'
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and not exists (
    select 1 from public.collectible_image_uploads i
    where i.storage_path=name and i.status='approved'
  )
  and (
    not exists (select 1 from public.collectible_image_uploads i where i.storage_path=name)
    or exists (
      select 1 from public.collectible_image_uploads i
      where i.storage_path=name and i.uploader_id=(select auth.uid()) and i.status='pending'
    )
  )
);