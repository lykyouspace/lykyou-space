grant select on public.member_space_journal to anon;
drop policy if exists "Journal owner or permitted audience can read" on public.member_space_journal;
create policy "Journal owner or permitted audience can read"
on public.member_space_journal for select
to anon, authenticated
using (
  user_id = (select auth.uid())
  or (
    visibility = 'public'
    and exists (
      select 1 from public.profiles p
      where p.id = member_space_journal.user_id
        and p.profile_visibility = 'public'
    )
  )
  or (
    (select auth.uid()) is not null
    and visibility = 'friends'
    and exists (
      select 1 from public.friendships f
      where f.user_low = least((select auth.uid()), member_space_journal.user_id)
        and f.user_high = greatest((select auth.uid()), member_space_journal.user_id)
    )
    and exists (
      select 1 from public.profiles p
      where p.id = member_space_journal.user_id
        and p.profile_visibility in ('public','members')
    )
  )
);
