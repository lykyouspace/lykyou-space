create policy collectible_photo_delete_rejected_staff on storage.objects
for delete to authenticated
using (
  bucket_id='collectible-photos'
  and exists (
    select 1 from public.collectible_image_uploads i
    where i.storage_path=name and i.status='rejected'
      and exists (
        select 1 from public.staff_roles sr
        where sr.user_id=(select auth.uid()) and sr.active=true and sr.role in ('owner','admin','moderator')
      )
  )
);