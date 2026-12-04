drop policy if exists group_quest_completions_read on public.group_quest_completions;
create policy group_quest_completions_read on public.group_quest_completions for select to authenticated using(user_id=(select auth.uid()) or is_moderator() or exists(select 1 from public.group_quest_bank q where q.id=group_quest_completions.quest_id and q.group_id is not null and private.is_active_group_member(q.group_id)));
create or replace function private.complete_group_participation_quest(p_quest_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare q public.group_quest_bank%rowtype; v_date date; v_xp integer;
begin
 if auth.uid() is null then raise exception 'Sign in to complete this quest.'; end if;
 select * into q from public.group_quest_bank where id=p_quest_id and is_active=true and quest_kind='participation';
 if not found then raise exception 'This activity is not available.'; end if;
 if q.group_id is not null and not private.is_active_group_member(q.group_id) then raise exception 'Join the group to complete this activity.'; end if;
 v_date := case when q.cadence='weekly' then date_trunc('week',timezone('Asia/Kolkata',now()))::date else timezone('Asia/Kolkata',now())::date end;
 v_xp := least(q.xp_reward,case when q.cadence='weekly' then 10 else 3 end);
 insert into public.group_quest_completions(quest_id,user_id,completion_date,is_correct,xp_awarded) values(q.id,auth.uid(),v_date,true,v_xp) on conflict(quest_id,user_id,completion_date) do nothing;
 if not found then raise exception 'You have already completed this quest for this period.'; end if;
 return jsonb_build_object('xp',v_xp,'completed',true);
end $$;
revoke all on function private.complete_group_participation_quest(uuid) from public,anon,authenticated;
create or replace function public.complete_group_participation_quest(p_quest_id uuid)
returns jsonb language sql security definer set search_path='' as $$ select private.complete_group_participation_quest(p_quest_id); $$;
revoke all on function public.complete_group_participation_quest(uuid) from public,anon;
grant execute on function public.complete_group_participation_quest(uuid) to authenticated;
insert into public.group_quest_bank(group_id,title,description,quest_kind,cadence,xp_reward,created_by)
select g.id,'Daily fandom moment','Take a few minutes to enjoy LYKN today. This is a trust-based check-in; no screenshots or links are required.','participation','daily',3,g.created_by
from public.groups g where g.slug<>'lykn-streaming-squad' and not exists(select 1 from public.group_quest_bank q where q.group_id=g.id and q.cadence='daily' and q.quest_kind='participation');
insert into public.group_quest_bank(group_id,title,description,quest_kind,cadence,xp_reward,created_by)
select g.id,'Weekly team spark','Join one group activity or contribute to a shared fandom moment this week. No proof upload is needed.','participation','weekly',10,g.created_by
from public.groups g where g.slug<>'lykn-streaming-squad' and not exists(select 1 from public.group_quest_bank q where q.group_id=g.id and q.cadence='weekly' and q.quest_kind='participation');
