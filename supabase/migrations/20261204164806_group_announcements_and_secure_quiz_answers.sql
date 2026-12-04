alter table public.group_quest_bank add column if not exists cadence text not null default 'daily' check(cadence in ('daily','weekly'));
create table if not exists public.group_announcements(
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.groups(id) on delete cascade,
 title text not null check(char_length(btrim(title)) between 3 and 120), body text not null default '' check(char_length(body)<=3000),
 created_by uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now()
);
alter table public.group_announcements enable row level security;
create policy group_announcements_beta_guard on public.group_announcements as restrictive for all to authenticated using(private.has_private_beta_site_access()) with check(private.has_private_beta_site_access());
create policy group_announcements_read on public.group_announcements for select to authenticated using(private.is_active_group_member(group_id) or is_moderator());
create policy group_announcements_manage on public.group_announcements for all to authenticated using(is_moderator() or exists(select 1 from public.groups g where g.id=group_announcements.group_id and g.created_by=(select auth.uid()))) with check(is_moderator() or exists(select 1 from public.groups g where g.id=group_announcements.group_id and g.created_by=(select auth.uid())));
grant select,insert,update,delete on public.group_announcements to authenticated;
revoke select on public.group_quest_questions from authenticated;
grant select(id,quest_id,prompt,options,explanation,display_order,created_at) on public.group_quest_questions to authenticated;
