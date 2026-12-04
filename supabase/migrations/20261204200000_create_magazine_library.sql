-- External PDF magazine library. Only metadata and URLs are stored in Supabase.
create table if not exists public.magazine_issues (
  id uuid primary key default gen_random_uuid(),
  issue_number text not null unique,
  title text not null,
  subtitle text,
  description text,
  cover_url text,
  pdf_url text not null,
  published_at date,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  display_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.magazine_issues enable row level security;
grant select, insert, update, delete on public.magazine_issues to authenticated;
create policy magazine_issues_beta_gate on public.magazine_issues as restrictive for all to authenticated
using ((select private.has_private_beta_site_access()))
with check ((select private.has_private_beta_site_access()));
create policy magazine_issues_read_published_or_admin on public.magazine_issues for select to authenticated
using (status = 'published' or (select public.is_admin()));
create policy magazine_issues_admin_insert on public.magazine_issues for insert to authenticated
with check ((select public.is_admin()) and created_by = (select auth.uid()));
create policy magazine_issues_admin_update on public.magazine_issues for update to authenticated
using ((select public.is_admin())) with check ((select public.is_admin()));
create policy magazine_issues_admin_delete on public.magazine_issues for delete to authenticated
using ((select public.is_admin()));
create index if not exists magazine_issues_status_order_idx on public.magazine_issues (status, display_order, published_at desc);
