-- Protect quiz answer keys and enforce the private-beta gate inside privileged quest RPCs.
-- Clients may read question text/options, but never the correct_option column.
revoke select on table public.group_quest_questions from anon, authenticated;
grant select (id, quest_id, prompt, options, explanation, display_order, created_at)
  on table public.group_quest_questions to authenticated;

create or replace function private.submit_group_quest_answer(p_question_id uuid, p_selected_option integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
 q public.group_quest_questions%rowtype;
 b public.group_quest_bank%rowtype;
 v_xp integer;
 v_correct boolean;
 v_date date := (timezone('Asia/Kolkata',now()))::date;
 v_day_start timestamptz := date_trunc('day',timezone('Asia/Kolkata',now())) at time zone 'Asia/Kolkata';
 v_today_xp integer;
begin
 if auth.uid() is null then raise exception 'Sign in to complete a quest.'; end if;
 if not private.has_private_beta_site_access() then raise exception 'LYKYOU Space beta access is required.'; end if;
 select * into q from public.group_quest_questions where id=p_question_id;
 if not found then raise exception 'This question is no longer available.'; end if;
 select * into b from public.group_quest_bank where id=q.quest_id and is_active=true;
 if not found then raise exception 'This quest is not active.'; end if;
 if b.group_id is not null and not private.is_active_group_member(b.group_id) then raise exception 'Join the group to complete this quest.'; end if;
 if p_selected_option<0 or p_selected_option>=jsonb_array_length(q.options) then raise exception 'Choose one of the available answers.'; end if;
 select coalesce(sum(xp_awarded),0) into v_today_xp from public.group_quest_completions where user_id=auth.uid() and created_at>=v_day_start;
 if v_today_xp>=20 then raise exception 'You have reached today’s group quest points limit.'; end if;
 v_correct := p_selected_option=q.correct_option;
 v_xp := least(case when v_correct then b.xp_reward else 2 end,20-v_today_xp);
 insert into public.group_quest_completions(quest_id,question_id,user_id,completion_date,selected_option,is_correct,xp_awarded)
 values(b.id,q.id,auth.uid(),v_date,p_selected_option,v_correct,v_xp)
 on conflict(quest_id,user_id,completion_date) do nothing;
 if not found then raise exception 'You have already completed today’s quest.'; end if;
 return jsonb_build_object('correct',v_correct,'xp',v_xp,'explanation',q.explanation);
end
$function$;

create or replace function private.complete_group_participation_quest(p_quest_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
 q public.group_quest_bank%rowtype;
 v_date date;
 v_xp integer;
 v_day_start timestamptz := date_trunc('day',timezone('Asia/Kolkata',now())) at time zone 'Asia/Kolkata';
 v_today_xp integer;
begin
 if auth.uid() is null then raise exception 'Sign in to complete a quest.'; end if;
 if not private.has_private_beta_site_access() then raise exception 'LYKYOU Space beta access is required.'; end if;
 select * into q from public.group_quest_bank where id=p_quest_id and is_active=true and quest_kind='participation';
 if not found then raise exception 'This activity is not available.'; end if;
 if q.group_id is not null and not private.is_active_group_member(q.group_id) then raise exception 'Join the group to complete this activity.'; end if;
 select coalesce(sum(xp_awarded),0) into v_today_xp from public.group_quest_completions where user_id=auth.uid() and created_at>=v_day_start;
 if v_today_xp>=20 then raise exception 'You have reached today’s group quest points limit.'; end if;
 v_date := case when q.cadence='weekly' then date_trunc('week',timezone('Asia/Kolkata',now()))::date else timezone('Asia/Kolkata',now())::date end;
 v_xp := least(least(q.xp_reward,case when q.cadence='weekly' then 10 else 3 end),20-v_today_xp);
 insert into public.group_quest_completions(quest_id,user_id,completion_date,is_correct,xp_awarded)
 values(q.id,auth.uid(),v_date,true,v_xp)
 on conflict(quest_id,user_id,completion_date) do nothing;
 if not found then raise exception 'You have already completed this quest for this period.'; end if;
 return jsonb_build_object('xp',v_xp,'completed',true);
end
$function$;

revoke all on function private.submit_group_quest_answer(uuid,integer) from public, anon;
grant execute on function private.submit_group_quest_answer(uuid,integer) to authenticated;
revoke all on function private.complete_group_participation_quest(uuid) from public, anon;
grant execute on function private.complete_group_participation_quest(uuid) to authenticated;
