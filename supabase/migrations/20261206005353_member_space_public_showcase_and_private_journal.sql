create table if not exists public.member_space_showcase (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  enabled boolean not null default false,
  intro text not null default '' check (char_length(intro) <= 500),
  featured_member text check (featured_member in ('WILLIAM','LEGO','NUT','HONG','TUI','OT5')),
  favourites text[] not null default '{}'::text[],
  show_favourites boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.member_space_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  entry_date timestamptz not null default now(),
  mood text not null default '💜 Inspired' check (char_length(mood) <= 40),
  body text not null check (char_length(body) between 1 and 3000),
  visibility text not null default 'private' check (visibility in ('private','friends','public')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists member_space_journal_user_date_idx
  on public.member_space_journal(user_id, entry_date desc);

alter table public.member_space_showcase enable row level security;
alter table public.member_space_journal enable row level security;

grant select on public.member_space_showcase to anon, authenticated;
grant insert, update, delete on public.member_space_showcase to authenticated;
grant select, insert, update, delete on public.member_space_journal to authenticated;

create policy "Showcase visible according to profile visibility"
on public.member_space_showcase for select
to anon, authenticated
using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.profiles p
    where p.id = member_space_showcase.user_id
      and (
        p.profile_visibility = 'public'
        or (p.profile_visibility = 'members' and (select auth.uid()) is not null)
      )
  )
);

create policy "Members manage their own showcase"
on public.member_space_showcase for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Journal owner or permitted audience can read"
on public.member_space_journal for select
to authenticated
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
    visibility = 'friends'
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

create policy "Members create their own journal entries"
on public.member_space_journal for insert
to authenticated
with check ((select auth.uid()) = user_id);

create policy "Members update their own journal entries"
on public.member_space_journal for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Members delete their own journal entries"
on public.member_space_journal for delete
to authenticated
using ((select auth.uid()) = user_id);
