-- Break the groups <-> group_members RLS recursion.
-- The helper reads membership with its owner privileges, but only for auth.uid().
create or replace function private.is_active_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.user_id = (select auth.uid())
      and gm.status = 'active'
  );
$$;

revoke all on function private.is_active_group_member(uuid) from public, anon;
grant execute on function private.is_active_group_member(uuid) to authenticated;

drop policy if exists groups_read_public_or_member on public.groups;
create policy groups_read_public_or_member
on public.groups
for select
to authenticated
using (
  visibility = 'public'
  or is_moderator()
  or (select private.is_active_group_member(id))
);
