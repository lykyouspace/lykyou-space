drop policy if exists "Members manage their own showcase" on public.member_space_showcase;
create policy "Members insert their own showcase" on public.member_space_showcase
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members update their own showcase" on public.member_space_showcase
for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Members delete their own showcase" on public.member_space_showcase
for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists group_announcements_read on public.group_announcements;
create policy group_announcements_read on public.group_announcements
for select to authenticated
using (
  private.is_active_group_member(group_id)
  or public.is_moderator()
  or exists (select 1 from public.groups g where g.id=group_announcements.group_id and g.visibility='public')
);

drop policy if exists group_members_read_self_owner_or_staff on public.group_members;
create policy group_members_read_self_owner_or_staff on public.group_members
for select to authenticated
using (
  user_id=(select auth.uid())
  or public.is_moderator()
  or exists (select 1 from public.groups g where g.id=group_members.group_id and g.created_by=(select auth.uid()))
  or (
    status='active'
    and exists (select 1 from public.groups g where g.id=group_members.group_id and g.visibility='public')
  )
);

do $block$
declare r record; v_using text; v_check text; v_sql text;
begin
  for r in
    select schemaname,tablename,policyname,qual,with_check
    from pg_policies
    where schemaname='public'
      and (coalesce(qual,'') like '%auth.uid()%' or coalesce(with_check,'') like '%auth.uid()%')
  loop
    v_using := case when r.qual is null then '' else ' using ('||replace(r.qual,'auth.uid()','(select auth.uid())')||')' end;
    v_check := case when r.with_check is null then '' else ' with check ('||replace(r.with_check,'auth.uid()','(select auth.uid())')||')' end;
    v_sql := format('alter policy %I on %I.%I%s%s',r.policyname,r.schemaname,r.tablename,v_using,v_check);
    execute v_sql;
  end loop;
end
$block$;
