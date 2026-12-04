-- Index the remaining group-feature foreign keys used by joins and ownership checks.
create index if not exists group_announcements_group_id_fk_idx on public.group_announcements(group_id);
create index if not exists group_announcements_created_by_fk_idx on public.group_announcements(created_by);
create index if not exists group_members_user_id_fk_idx on public.group_members(user_id);
create index if not exists group_mission_completions_user_id_fk_idx on public.group_mission_completions(user_id);
create index if not exists group_missions_created_by_fk_idx on public.group_missions(created_by);
create index if not exists group_project_tasks_assigned_to_fk_idx on public.group_project_tasks(assigned_to);
create index if not exists group_project_tasks_created_by_fk_idx on public.group_project_tasks(created_by);
create index if not exists group_projects_created_by_fk_idx on public.group_projects(created_by);
create index if not exists group_quest_bank_created_by_fk_idx on public.group_quest_bank(created_by);
create index if not exists group_quest_bank_group_id_fk_idx on public.group_quest_bank(group_id);
create index if not exists group_quest_completions_question_id_fk_idx on public.group_quest_completions(question_id);
create index if not exists group_streaming_campaigns_created_by_fk_idx on public.group_streaming_campaigns(created_by);
create index if not exists group_streaming_checkins_user_id_fk_idx on public.group_streaming_checkins(user_id);
create index if not exists group_streaming_sessions_created_by_fk_idx on public.group_streaming_sessions(created_by);

-- Keep membership self checks init-plan friendly.
drop policy if exists group_members_leave_self on public.group_members;
create policy group_members_leave_self on public.group_members
for delete to authenticated
using ((user_id = (select auth.uid())) or is_moderator());

drop policy if exists group_members_request_self on public.group_members;
create policy group_members_request_self on public.group_members
for insert to authenticated
with check ((user_id = (select auth.uid())) and status='pending' and member_role='member');

-- Split write-only organiser policies from SELECT policies to avoid redundant permissive SELECT evaluation.
drop policy if exists group_announcements_manage on public.group_announcements;
create policy group_announcements_insert_manage on public.group_announcements
for insert to authenticated
with check (is_moderator() or exists(select 1 from public.groups g where g.id=group_id and g.created_by=(select auth.uid())));
create policy group_announcements_update_manage on public.group_announcements
for update to authenticated
using (is_moderator() or exists(select 1 from public.groups g where g.id=group_id and g.created_by=(select auth.uid())))
with check (is_moderator() or exists(select 1 from public.groups g where g.id=group_id and g.created_by=(select auth.uid())));
create policy group_announcements_delete_manage on public.group_announcements
for delete to authenticated
using (is_moderator() or exists(select 1 from public.groups g where g.id=group_id and g.created_by=(select auth.uid())));

drop policy if exists group_quest_bank_manage on public.group_quest_bank;
create policy group_quest_bank_insert_manage on public.group_quest_bank
for insert to authenticated
with check (is_moderator() or exists(select 1 from public.groups g where g.id=group_id and g.created_by=(select auth.uid())));
create policy group_quest_bank_update_manage on public.group_quest_bank
for update to authenticated
using (is_moderator() or exists(select 1 from public.groups g where g.id=group_quest_bank.group_id and g.created_by=(select auth.uid())))
with check (is_moderator() or exists(select 1 from public.groups g where g.id=group_quest_bank.group_id and g.created_by=(select auth.uid())));
create policy group_quest_bank_delete_manage on public.group_quest_bank
for delete to authenticated
using (is_moderator() or exists(select 1 from public.groups g where g.id=group_quest_bank.group_id and g.created_by=(select auth.uid())));

drop policy if exists group_quest_questions_manage on public.group_quest_questions;
create policy group_quest_questions_insert_manage on public.group_quest_questions
for insert to authenticated
with check (is_moderator() or exists(select 1 from public.group_quest_bank q join public.groups g on g.id=q.group_id where q.id=group_quest_questions.quest_id and g.created_by=(select auth.uid())));
create policy group_quest_questions_update_manage on public.group_quest_questions
for update to authenticated
using (is_moderator() or exists(select 1 from public.group_quest_bank q join public.groups g on g.id=q.group_id where q.id=group_quest_questions.quest_id and g.created_by=(select auth.uid())))
with check (is_moderator() or exists(select 1 from public.group_quest_bank q join public.groups g on g.id=q.group_id where q.id=group_quest_questions.quest_id and g.created_by=(select auth.uid())));
create policy group_quest_questions_delete_manage on public.group_quest_questions
for delete to authenticated
using (is_moderator() or exists(select 1 from public.group_quest_bank q join public.groups g on g.id=q.group_id where q.id=group_quest_questions.quest_id and g.created_by=(select auth.uid())));

drop policy if exists group_streaming_campaigns_manage on public.group_streaming_campaigns;
create policy group_streaming_campaigns_insert_manage on public.group_streaming_campaigns
for insert to authenticated
with check (is_moderator() or exists(select 1 from public.groups g where g.id=group_streaming_campaigns.group_id and g.created_by=(select auth.uid())));
create policy group_streaming_campaigns_update_manage on public.group_streaming_campaigns
for update to authenticated
using (is_moderator() or exists(select 1 from public.groups g where g.id=group_streaming_campaigns.group_id and g.created_by=(select auth.uid())))
with check (is_moderator() or exists(select 1 from public.groups g where g.id=group_streaming_campaigns.group_id and g.created_by=(select auth.uid())));
create policy group_streaming_campaigns_delete_manage on public.group_streaming_campaigns
for delete to authenticated
using (is_moderator() or exists(select 1 from public.groups g where g.id=group_streaming_campaigns.group_id and g.created_by=(select auth.uid())));

drop policy if exists group_streaming_sessions_manage on public.group_streaming_sessions;
create policy group_streaming_sessions_insert_manage on public.group_streaming_sessions
for insert to authenticated
with check (is_moderator() or exists(select 1 from public.group_streaming_campaigns c join public.groups g on g.id=c.group_id where c.id=group_streaming_sessions.campaign_id and g.created_by=(select auth.uid())));
create policy group_streaming_sessions_update_manage on public.group_streaming_sessions
for update to authenticated
using (is_moderator() or exists(select 1 from public.group_streaming_campaigns c join public.groups g on g.id=c.group_id where c.id=group_streaming_sessions.campaign_id and g.created_by=(select auth.uid())))
with check (is_moderator() or exists(select 1 from public.group_streaming_campaigns c join public.groups g on g.id=c.group_id where c.id=group_streaming_sessions.campaign_id and g.created_by=(select auth.uid())));
create policy group_streaming_sessions_delete_manage on public.group_streaming_sessions
for delete to authenticated
using (is_moderator() or exists(select 1 from public.group_streaming_campaigns c join public.groups g on g.id=c.group_id where c.id=group_streaming_sessions.campaign_id and g.created_by=(select auth.uid())));
