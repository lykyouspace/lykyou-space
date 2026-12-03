drop policy if exists group_members_read_self_or_staff on public.group_members;
create policy group_members_read_self_owner_or_staff on public.group_members for select to authenticated
using (user_id=(select auth.uid()) or is_moderator() or exists (
 select 1 from public.groups g where g.id=group_members.group_id and g.created_by=(select auth.uid())
));