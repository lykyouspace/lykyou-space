-- Shared community photos for the LYKN collectible catalogue.
create table if not exists public.collectible_image_uploads (
  id uuid primary key default gen_random_uuid(),
  collectible_id text not null,
  uploader_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  caption text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists collectible_image_uploads_item_status_idx on public.collectible_image_uploads (collectible_id, status, created_at desc);
create index if not exists collectible_image_uploads_uploader_idx on public.collectible_image_uploads (uploader_id, created_at desc);

create table if not exists public.collectible_member_status (
  user_id uuid not null references auth.users(id) on delete cascade,
  collectible_id text not null,
  status text not null check (status in ('have','dont_have','on_the_way','want')),
  updated_at timestamptz not null default now(),
  primary key (user_id, collectible_id)
);
create index if not exists collectible_member_status_item_idx on public.collectible_member_status (collectible_id, status);
alter table public.collectible_image_uploads enable row level security;
alter table public.collectible_member_status enable row level security;
grant select, insert, update, delete on public.collectible_image_uploads to authenticated;
grant select, insert, update, delete on public.collectible_member_status to authenticated;

create policy collectible_images_read_visible on public.collectible_image_uploads for select to authenticated
using (status = 'approved' or uploader_id = (select auth.uid()) or exists (
  select 1 from public.staff_roles sr where sr.user_id = (select auth.uid()) and sr.active = true and sr.role in ('owner','admin','moderator')
));
create policy collectible_images_submit_own on public.collectible_image_uploads for insert to authenticated
with check (uploader_id = (select auth.uid()) and status = 'pending' and reviewed_by is null and reviewed_at is null);
create policy collectible_images_review_staff on public.collectible_image_uploads for update to authenticated
using (exists (select 1 from public.staff_roles sr where sr.user_id = (select auth.uid()) and sr.active = true and sr.role in ('owner','admin','moderator')))
with check (status in ('approved','rejected') and reviewed_by = (select auth.uid()));
create policy collectible_images_delete_own_pending on public.collectible_image_uploads for delete to authenticated
using (uploader_id = (select auth.uid()) and status = 'pending');

create policy collectible_status_read_own on public.collectible_member_status for select to authenticated using (user_id = (select auth.uid()));
create policy collectible_status_insert_own on public.collectible_member_status for insert to authenticated with check (user_id = (select auth.uid()));
create policy collectible_status_update_own on public.collectible_member_status for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy collectible_status_delete_own on public.collectible_member_status for delete to authenticated using (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('collectible-photos','collectible-photos',false,2097152,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=false,file_size_limit=2097152,allowed_mime_types=array['image/jpeg','image/png','image/webp'];

create policy collectible_photo_upload_own_folder on storage.objects for insert to authenticated
with check (bucket_id='collectible-photos' and (storage.foldername(name))[1]='submissions'
  and (storage.foldername(name))[2]=(select auth.uid())::text
  and (select private.has_private_beta_site_access()));
create policy collectible_photo_read_approved_or_owner on storage.objects for select to authenticated
using (bucket_id='collectible-photos' and (select private.has_private_beta_site_access()) and exists (
  select 1 from public.collectible_image_uploads i where i.storage_path=name
  and (i.status='approved' or i.uploader_id=(select auth.uid()) or exists (
    select 1 from public.staff_roles sr where sr.user_id=(select auth.uid()) and sr.active=true and sr.role in ('owner','admin','moderator')
  ))
));
create policy collectible_photo_delete_own_pending on storage.objects for delete to authenticated
using (bucket_id='collectible-photos' and (storage.foldername(name))[1]='submissions'
  and (storage.foldername(name))[2]=(select auth.uid())::text and exists (
    select 1 from public.collectible_image_uploads i where i.storage_path=name and i.uploader_id=(select auth.uid()) and i.status='pending'
  ));
