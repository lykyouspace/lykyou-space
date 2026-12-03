-- Member-created groups and lightweight collaboration tools.
create table if not exists public.group_missions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 100),
  description text not null default '' check (char_length(description) <= 1000),
  goal_count integer not null default 1 check (goal_count between 1 and 10000),
  status text not null default 'active' check (status in ('active','completed','archived')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.group_mission_completions (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.group_missions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (mission_id,user_id)
);
create table if not exists public.group_projects (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 100),
  description text not null default '' check (char_length(description) <= 1500),
  status text not null default 'active' check (status in ('active','completed','archived')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.group_project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.group_projects(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 120),
  details text not null default '' check (char_length(details) <= 1000),
  assigned_to uuid references auth.users(id) on delete set null,
  due_at timestamptz,
  status text not null default 'todo' check (status in ('todo','in_progress','done')),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists group_missions_group_idx on public.group_missions(group_id,created_at desc);
create index if not exists group_mission_completions_mission_idx on public.group_mission_completions(mission_id);
create index if not exists group_projects_group_idx on public.group_projects(group_id,created_at desc);
create index if not exists group_project_tasks_project_idx on public.group_project_tasks(project_id,created_at);
alter table public.group_missions enable row level security;
alter table public.group_mission_completions enable row level security;
alter table public.group_projects enable row level security;
alter table public.group_project_tasks enable row level security;
drop policy if exists groups_manage_staff on public.groups;
create policy groups_create_member on public.groups for insert to authenticated
with check (created_by = (select auth.uid()) and visibility in ('public','private'));
create policy groups_update_owner_or_staff on public.groups for update to authenticated
using (created_by = (select auth.uid()) or is_moderator())
with check (created_by = (select auth.uid()) or is_moderator());
create policy groups_delete_owner_or_staff on public.groups for delete to authenticated
using (created_by = (select auth.uid()) or is_moderator());
create or replace function private.add_group_creator_as_owner()
returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.group_members(group_id,user_id,member_role,status)
  values (new.id,new.created_by,'owner','active')
  on conflict (group_id,user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.add_group_creator_as_owner() from public, anon, authenticated;
drop trigger if exists groups_add_creator_owner on public.groups;
create trigger groups_add_creator_owner after insert on public.groups
for each row execute function private.add_group_creator_as_owner();
drop policy if exists group_members_manage_staff on public.group_members;
create policy group_members_manage_owner_or_staff on public.group_members for update to authenticated
using (is_moderator() or exists (select 1 from public.groups g where g.id=group_members.group_id and g.created_by=(select auth.uid())))
with check (is_moderator() or exists (select 1 from public.groups g where g.id=group_members.group_id and g.created_by=(select auth.uid())));
create policy group_missions_member_read on public.group_missions for select to authenticated
using (exists (select 1 from public.group_members gm where gm.group_id=group_missions.group_id and gm.user_id=(select auth.uid()) and gm.status='active') or is_moderator());
create policy group_missions_owner_insert on public.group_missions for insert to authenticated
with check (created_by=(select auth.uid()) and exists (select 1 from public.groups g where g.id=group_missions.group_id and (g.created_by=(select auth.uid()) or is_moderator())));
create policy group_missions_owner_update on public.group_missions for update to authenticated
using (exists (select 1 from public.groups g where g.id=group_missions.group_id and (g.created_by=(select auth.uid()) or is_moderator())))
with check (exists (select 1 from public.groups g where g.id=group_missions.group_id and (g.created_by=(select auth.uid()) or is_moderator())));
create policy group_missions_owner_delete on public.group_missions for delete to authenticated
using (exists (select 1 from public.groups g where g.id=group_missions.group_id and (g.created_by=(select auth.uid()) or is_moderator())));
create policy group_mission_completions_member_read on public.group_mission_completions for select to authenticated
using (exists (select 1 from public.group_missions m join public.group_members gm on gm.group_id=m.group_id where m.id=group_mission_completions.mission_id and gm.user_id=(select auth.uid()) and gm.status='active') or is_moderator());
create policy group_mission_completions_self_insert on public.group_mission_completions for insert to authenticated
with check (user_id=(select auth.uid()) and exists (select 1 from public.group_missions m join public.group_members gm on gm.group_id=m.group_id where m.id=group_mission_completions.mission_id and m.status='active' and gm.user_id=(select auth.uid()) and gm.status='active'));
create policy group_mission_completions_self_delete on public.group_mission_completions for delete to authenticated
using (user_id=(select auth.uid()) or is_moderator());
create policy group_projects_member_read on public.group_projects for select to authenticated
using (exists (select 1 from public.group_members gm where gm.group_id=group_projects.group_id and gm.user_id=(select auth.uid()) and gm.status='active') or is_moderator());
create policy group_projects_owner_insert on public.group_projects for insert to authenticated
with check (created_by=(select auth.uid()) and exists (select 1 from public.groups g where g.id=group_projects.group_id and (g.created_by=(select auth.uid()) or is_moderator())));
create policy group_projects_owner_update on public.group_projects for update to authenticated
using (exists (select 1 from public.groups g where g.id=group_projects.group_id and (g.created_by=(select auth.uid()) or is_moderator())))
with check (exists (select 1 from public.groups g where g.id=group_projects.group_id and (g.created_by=(select auth.uid()) or is_moderator())));
create policy group_projects_owner_delete on public.group_projects for delete to authenticated
using (exists (select 1 from public.groups g where g.id=group_projects.group_id and (g.created_by=(select auth.uid()) or is_moderator())));
create policy group_project_tasks_member_read on public.group_project_tasks for select to authenticated
using (exists (select 1 from public.group_projects p join public.group_members gm on gm.group_id=p.group_id where p.id=group_project_tasks.project_id and gm.user_id=(select auth.uid()) and gm.status='active') or is_moderator());
create policy group_project_tasks_member_insert on public.group_project_tasks for insert to authenticated
with check (created_by=(select auth.uid()) and exists (select 1 from public.group_projects p join public.group_members gm on gm.group_id=p.group_id where p.id=group_project_tasks.project_id and gm.user_id=(select auth.uid()) and gm.status='active'));
create policy group_project_tasks_member_update on public.group_project_tasks for update to authenticated
using (exists (select 1 from public.group_projects p join public.group_members gm on gm.group_id=p.group_id where p.id=group_project_tasks.project_id and gm.user_id=(select auth.uid()) and gm.status='active'))
with check (exists (select 1 from public.group_projects p join public.group_members gm on gm.group_id=p.group_id where p.id=group_project_tasks.project_id and gm.user_id=(select auth.uid()) and gm.status='active'));
create policy group_project_tasks_creator_delete on public.group_project_tasks for delete to authenticated
using (created_by=(select auth.uid()) or is_moderator());
grant select, insert, update, delete on public.group_missions, public.group_mission_completions, public.group_projects, public.group_project_tasks to authenticated;
