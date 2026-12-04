drop policy if exists magazine_issues_read_published_or_admin on public.magazine_issues;
create policy magazine_issues_read_published_or_admin
on public.magazine_issues
for select
to authenticated
using (status in ('published','archived') or (select public.is_admin()));