drop policy if exists collectible_photo_upload_own_folder on storage.objects;
create policy collectible_photo_upload_own_folder on storage.objects
for insert to authenticated
with check (
  bucket_id='collectible-photos'
  and (storage.foldername(name))[1]='submissions'
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and (select private.has_private_beta_site_access())
);