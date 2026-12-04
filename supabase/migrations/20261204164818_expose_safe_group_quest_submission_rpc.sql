create or replace function public.submit_group_quest_answer(p_question_id uuid,p_selected_option integer)
returns jsonb language sql security definer set search_path='' as $$
 select private.submit_group_quest_answer(p_question_id,p_selected_option);
$$;
revoke all on function public.submit_group_quest_answer(uuid,integer) from public,anon;
grant execute on function public.submit_group_quest_answer(uuid,integer) to authenticated;
