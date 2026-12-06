-- Campaigns: separate published reads from staff writes.
drop policy if exists campaigns_manage_staff on public.campaigns;
alter policy campaigns_read_published on public.campaigns to anon using (status='published');
create policy campaigns_read_published_authenticated on public.campaigns
for select to authenticated using (status='published' or public.is_admin() or public.is_moderator());
create policy campaigns_insert_staff on public.campaigns for insert to authenticated
with check (public.is_admin() or public.is_moderator());
create policy campaigns_update_staff on public.campaigns for update to authenticated
using (public.is_admin() or public.is_moderator()) with check (public.is_admin() or public.is_moderator());
create policy campaigns_delete_staff on public.campaigns for delete to authenticated
using (public.is_admin() or public.is_moderator());

-- Events: separate public reads and staff/organiser writes.
drop policy if exists events_manage_staff on public.events;
alter policy events_read_published on public.events to anon using (status='published');
create policy events_read_published_authenticated on public.events
for select to authenticated using (status='published' or public.is_admin() or public.is_moderator() or public.is_event_organiser_for(id));
create policy events_insert_staff on public.events for insert to authenticated
with check (public.is_admin() or public.is_moderator() or public.is_event_organiser_for(id));
create policy events_update_staff on public.events for update to authenticated
using (public.is_admin() or public.is_moderator() or public.is_event_organiser_for(id))
with check (public.is_admin() or public.is_moderator() or public.is_event_organiser_for(id));
create policy events_delete_staff on public.events for delete to authenticated
using (public.is_admin() or public.is_moderator() or public.is_event_organiser_for(id));

-- Event staff: keep scoped reads, reserve writes for the owner.
drop policy if exists event_staff_manage_owner on public.event_staff;
create policy event_staff_insert_owner on public.event_staff for insert to authenticated with check (public.is_owner());
create policy event_staff_update_owner on public.event_staff for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy event_staff_delete_owner on public.event_staff for delete to authenticated using (public.is_owner());

-- LYKN schedule: public reads are only published rows; admin writes remain.
drop policy if exists lykn_schedule_manage_admin on public.lykn_schedule_entries;
alter policy lykn_schedule_read_published on public.lykn_schedule_entries to anon using (status='published');
create policy lykn_schedule_read_published_authenticated on public.lykn_schedule_entries
for select to authenticated using (status='published' or public.is_admin());
create policy lykn_schedule_insert_admin on public.lykn_schedule_entries for insert to authenticated with check (public.is_admin());
create policy lykn_schedule_update_admin on public.lykn_schedule_entries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy lykn_schedule_delete_admin on public.lykn_schedule_entries for delete to authenticated using (public.is_admin());

-- LYKN updates: same published-read/admin-write separation.
drop policy if exists lykn_updates_manage_admin on public.lykn_updates;
alter policy lykn_updates_read_published on public.lykn_updates to anon using (status='published');
create policy lykn_updates_read_published_authenticated on public.lykn_updates
for select to authenticated using (status='published' or public.is_admin());
create policy lykn_updates_insert_admin on public.lykn_updates for insert to authenticated with check (public.is_admin());
create policy lykn_updates_update_admin on public.lykn_updates for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy lykn_updates_delete_admin on public.lykn_updates for delete to authenticated using (public.is_admin());

-- Project staff: keep scoped reads, reserve writes for the owner.
drop policy if exists project_staff_manage_owner on public.project_staff;
create policy project_staff_insert_owner on public.project_staff for insert to authenticated with check (public.is_owner());
create policy project_staff_update_owner on public.project_staff for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy project_staff_delete_owner on public.project_staff for delete to authenticated using (public.is_owner());

-- Project tasks: the read policy already includes staff and organisers.
drop policy if exists project_tasks_manage_staff on public.project_tasks;
create policy project_tasks_insert_staff on public.project_tasks for insert to authenticated
with check (public.is_admin() or public.is_moderator() or public.is_project_organiser_for(project_id));
create policy project_tasks_update_staff on public.project_tasks for update to authenticated
using (public.is_admin() or public.is_moderator() or public.is_project_organiser_for(project_id))
with check (public.is_admin() or public.is_moderator() or public.is_project_organiser_for(project_id));
create policy project_tasks_delete_staff on public.project_tasks for delete to authenticated
using (public.is_admin() or public.is_moderator() or public.is_project_organiser_for(project_id));

-- Projects: split public reads and combine member submission with staff permissions.
drop policy if exists projects_manage_staff on public.projects;
drop policy if exists projects_submit_self on public.projects;
drop policy if exists projects_update_owner_pending on public.projects;
alter policy projects_read_published_or_owner on public.projects to anon using (status='published');
create policy projects_read_published_or_owner_authenticated on public.projects
for select to authenticated
using (status='published' or owner_id=(select auth.uid()) or public.is_admin() or public.is_moderator() or public.is_project_organiser_for(id));
create policy projects_insert_owner_or_staff on public.projects for insert to authenticated
with check (
  public.is_admin() or public.is_moderator() or public.is_project_organiser_for(id)
  or (owner_id=(select auth.uid()) and status='pending')
);
create policy projects_update_owner_or_staff on public.projects for update to authenticated
using (
  public.is_admin() or public.is_moderator() or public.is_project_organiser_for(id)
  or (owner_id=(select auth.uid()) and status='pending')
)
with check (
  public.is_admin() or public.is_moderator() or public.is_project_organiser_for(id)
  or (owner_id=(select auth.uid()) and status='pending')
);
create policy projects_delete_staff on public.projects for delete to authenticated
using (public.is_admin() or public.is_moderator() or public.is_project_organiser_for(id));

-- User badges: public read remains; only staff writes.
drop policy if exists user_badges_admin_manage on public.user_badges;
create policy user_badges_insert_admin on public.user_badges for insert to authenticated with check (public.is_admin());
create policy user_badges_update_admin on public.user_badges for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy user_badges_delete_admin on public.user_badges for delete to authenticated using (public.is_admin());
