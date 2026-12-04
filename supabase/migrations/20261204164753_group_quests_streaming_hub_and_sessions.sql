-- Daily/weekly group quest bank, protected quiz answers, and streaming campaign/session records.
create table if not exists public.group_quest_bank (
 id uuid primary key default gen_random_uuid(), group_id uuid references public.groups(id) on delete cascade,
 title text not null check (char_length(btrim(title)) between 3 and 120), description text not null default '',
 quest_kind text not null default 'quiz' check (quest_kind in ('quiz','participation')),
 xp_reward integer not null default 10 check (xp_reward between 1 and 100), platform text,
 is_active boolean not null default true, created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
create table if not exists public.group_quest_questions (
 id uuid primary key default gen_random_uuid(), quest_id uuid not null references public.group_quest_bank(id) on delete cascade,
 prompt text not null check (char_length(btrim(prompt)) between 5 and 500),
 options jsonb not null check (jsonb_typeof(options)='array' and jsonb_array_length(options) between 2 and 6),
 correct_option integer not null check (correct_option between 0 and 5), explanation text not null default '',
 display_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.group_quest_completions (
 id uuid primary key default gen_random_uuid(), quest_id uuid not null references public.group_quest_bank(id) on delete cascade,
 question_id uuid references public.group_quest_questions(id) on delete set null,
 user_id uuid not null references auth.users(id) on delete cascade,
 completion_date date not null default (timezone('Asia/Kolkata',now()))::date,
 selected_option integer, is_correct boolean not null default false, xp_awarded integer not null default 0,
 created_at timestamptz not null default now(), unique(quest_id,user_id,completion_date)
);
create table if not exists public.group_streaming_campaigns (
 id uuid primary key default gen_random_uuid(), group_id uuid not null references public.groups(id) on delete cascade,
 title text not null check (char_length(btrim(title)) between 3 and 120), description text not null default '',
 focus text not null default 'group', starts_at timestamptz, ends_at timestamptz,
 official_links jsonb not null default '[]'::jsonb,
 status text not null default 'active' check (status in ('draft','active','completed','archived')),
 created_by uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now()
);
create table if not exists public.group_streaming_sessions (
 id uuid primary key default gen_random_uuid(), campaign_id uuid not null references public.group_streaming_campaigns(id) on delete cascade,
 title text not null check (char_length(btrim(title)) between 3 and 120), starts_at timestamptz not null, ends_at timestamptz,
 instructions text not null default '', platform_links jsonb not null default '[]'::jsonb,
 created_by uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now()
);
create table if not exists public.group_streaming_checkins (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.group_streaming_sessions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade, checked_in_at timestamptz not null default now(),
 unique(session_id,user_id)
);
alter table public.group_quest_bank add column if not exists cadence text not null default 'daily' check(cadence in ('daily','weekly'));
create index if not exists group_quest_bank_active_idx on public.group_quest_bank(is_active,group_id);
create index if not exists group_quest_questions_quest_idx on public.group_quest_questions(quest_id,display_order);
create index if not exists group_quest_completions_daily_idx on public.group_quest_completions(user_id,completion_date);
create index if not exists group_streaming_campaigns_group_idx on public.group_streaming_campaigns(group_id,status,starts_at);
create index if not exists group_streaming_sessions_campaign_idx on public.group_streaming_sessions(campaign_id,starts_at);
create index if not exists group_streaming_checkins_session_idx on public.group_streaming_checkins(session_id);
alter table public.group_quest_bank enable row level security;
alter table public.group_quest_questions enable row level security;
alter table public.group_quest_completions enable row level security;
alter table public.group_streaming_campaigns enable row level security;
alter table public.group_streaming_sessions enable row level security;
alter table public.group_streaming_checkins enable row level security;
create policy group_quest_bank_beta_guard on public.group_quest_bank as restrictive for all to authenticated using(private.has_private_beta_site_access()) with check(private.has_private_beta_site_access());
create policy group_quest_questions_beta_guard on public.group_quest_questions as restrictive for all to authenticated using(private.has_private_beta_site_access()) with check(private.has_private_beta_site_access());
create policy group_quest_completions_beta_guard on public.group_quest_completions as restrictive for all to authenticated using(private.has_private_beta_site_access()) with check(private.has_private_beta_site_access());
create policy group_streaming_campaigns_beta_guard on public.group_streaming_campaigns as restrictive for all to authenticated using(private.has_private_beta_site_access()) with check(private.has_private_beta_site_access());
create policy group_streaming_sessions_beta_guard on public.group_streaming_sessions as restrictive for all to authenticated using(private.has_private_beta_site_access()) with check(private.has_private_beta_site_access());
create policy group_streaming_checkins_beta_guard on public.group_streaming_checkins as restrictive for all to authenticated using(private.has_private_beta_site_access()) with check(private.has_private_beta_site_access());
create policy group_quest_bank_read on public.group_quest_bank for select to authenticated using(group_id is null or private.is_active_group_member(group_id) or is_moderator());
create policy group_quest_bank_manage on public.group_quest_bank for all to authenticated using(is_moderator() or exists(select 1 from public.groups g where g.id=group_quest_bank.group_id and g.created_by=(select auth.uid()))) with check(is_moderator() or exists(select 1 from public.groups g where g.id=group_quest_bank.group_id and g.created_by=(select auth.uid())));
create policy group_quest_questions_read on public.group_quest_questions for select to authenticated using(exists(select 1 from public.group_quest_bank q where q.id=group_quest_questions.quest_id));
create policy group_quest_questions_manage on public.group_quest_questions for all to authenticated using(is_moderator() or exists(select 1 from public.group_quest_bank q join public.groups g on g.id=q.group_id where q.id=group_quest_questions.quest_id and g.created_by=(select auth.uid()))) with check(is_moderator() or exists(select 1 from public.group_quest_bank q join public.groups g on g.id=q.group_id where q.id=group_quest_questions.quest_id and g.created_by=(select auth.uid())));
create policy group_quest_completions_read on public.group_quest_completions for select to authenticated using(user_id=(select auth.uid()) or is_moderator());
create policy group_streaming_campaigns_read on public.group_streaming_campaigns for select to authenticated using(private.is_active_group_member(group_id) or is_moderator());
create policy group_streaming_campaigns_manage on public.group_streaming_campaigns for all to authenticated using(is_moderator() or exists(select 1 from public.groups g where g.id=group_streaming_campaigns.group_id and g.created_by=(select auth.uid()))) with check(is_moderator() or exists(select 1 from public.groups g where g.id=group_streaming_campaigns.group_id and g.created_by=(select auth.uid())));
create policy group_streaming_sessions_read on public.group_streaming_sessions for select to authenticated using(exists(select 1 from public.group_streaming_campaigns c where c.id=group_streaming_sessions.campaign_id and private.is_active_group_member(c.group_id)) or is_moderator());
create policy group_streaming_sessions_manage on public.group_streaming_sessions for all to authenticated using(is_moderator() or exists(select 1 from public.group_streaming_campaigns c join public.groups g on g.id=c.group_id where c.id=group_streaming_sessions.campaign_id and g.created_by=(select auth.uid()))) with check(is_moderator() or exists(select 1 from public.group_streaming_campaigns c join public.groups g on g.id=c.group_id where c.id=group_streaming_sessions.campaign_id and g.created_by=(select auth.uid())));
create policy group_streaming_checkins_read on public.group_streaming_checkins for select to authenticated using(user_id=(select auth.uid()) or is_moderator() or exists(select 1 from public.group_streaming_sessions s join public.group_streaming_campaigns c on c.id=s.campaign_id where s.id=group_streaming_checkins.session_id and private.is_active_group_member(c.group_id)));
create policy group_streaming_checkins_insert on public.group_streaming_checkins for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.group_streaming_sessions s join public.group_streaming_campaigns c on c.id=s.campaign_id where s.id=group_streaming_checkins.session_id and private.is_active_group_member(c.group_id)));
grant select,insert,update,delete on public.group_quest_bank,public.group_quest_questions,public.group_quest_completions,public.group_streaming_campaigns,public.group_streaming_sessions,public.group_streaming_checkins to authenticated;
create or replace function private.submit_group_quest_answer(p_question_id uuid,p_selected_option integer) returns jsonb language plpgsql security definer set search_path='' as $$
declare q public.group_quest_questions%rowtype; b public.group_quest_bank%rowtype; v_xp integer; v_correct boolean; v_date date := (timezone('Asia/Kolkata',now()))::date;
begin
 if auth.uid() is null then raise exception 'Sign in to complete a quest.'; end if;
 select * into q from public.group_quest_questions where id=p_question_id; if not found then raise exception 'This question is no longer available.'; end if;
 select * into b from public.group_quest_bank where id=q.quest_id and is_active=true; if not found then raise exception 'This quest is not active.'; end if;
 if b.group_id is not null and not private.is_active_group_member(b.group_id) then raise exception 'Join the group to complete this quest.'; end if;
 if p_selected_option<0 or p_selected_option>=jsonb_array_length(q.options) then raise exception 'Choose one of the available answers.'; end if;
 v_correct := p_selected_option=q.correct_option; v_xp := case when v_correct then b.xp_reward else 2 end;
 insert into public.group_quest_completions(quest_id,question_id,user_id,completion_date,selected_option,is_correct,xp_awarded) values(b.id,q.id,auth.uid(),v_date,p_selected_option,v_correct,v_xp) on conflict(quest_id,user_id,completion_date) do nothing;
 if not found then raise exception 'You have already completed today’s quest.'; end if;
 return jsonb_build_object('correct',v_correct,'xp',v_xp,'explanation',q.explanation);
end $$;
revoke all on function private.submit_group_quest_answer(uuid,integer) from public,anon,authenticated;
grant execute on function private.submit_group_quest_answer(uuid,integer) to authenticated;
