grant execute on function private.complete_group_participation_quest(uuid) to authenticated;
create or replace function public.submit_group_quest_answer(p_question_id uuid,p_selected_option integer)
returns jsonb language sql security invoker set search_path='' as $$ select private.submit_group_quest_answer(p_question_id,p_selected_option); $$;
create or replace function public.complete_group_participation_quest(p_quest_id uuid)
returns jsonb language sql security invoker set search_path='' as $$ select private.complete_group_participation_quest(p_quest_id); $$;
revoke all on function public.submit_group_quest_answer(uuid,integer) from public,anon;
revoke all on function public.complete_group_participation_quest(uuid) from public,anon;
grant execute on function public.submit_group_quest_answer(uuid,integer) to authenticated;
grant execute on function public.complete_group_participation_quest(uuid) to authenticated;
