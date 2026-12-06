do $block$
declare
  r record;
  v_definition text;
  v_call_args text;
  v_wrapper text;
  v_helper boolean;
begin
  execute 'grant usage on schema private to anon, authenticated';
  for r in
    select p.oid, p.proname, pg_get_function_arguments(p.oid) as arguments,
           pg_get_function_result(p.oid) as result_type, p.pronargs
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.prosecdef
      and p.proname = any(array[
        'admin_award_member_badge','assign_staff_role','create_project_task',
        'end_beta_tester_access','end_private_beta_and_open_space','grant_beta_tester_access',
        'is_admin','is_blocked_between','is_event_organiser_for','is_moderator','is_owner',
        'is_project_organiser_for','is_staff','leave_project_task','record_music_listen',
        'respond_friend_request','send_friend_request','transfer_ownership','volunteer_for_project_task'
      ])
  loop
    v_definition := pg_get_functiondef(r.oid);
    v_definition := replace(v_definition,
      'FUNCTION public.' || r.proname || '(',
      'FUNCTION private._secure_' || r.proname || '(');
    execute v_definition;

    select string_agg('$' || n, ', ' order by n)
      into v_call_args
      from generate_series(1, r.pronargs) as n;

    v_wrapper := format(
      'create or replace function public.%I(%s) returns %s language sql security invoker set search_path to '''' as $wrapper$ select private._secure_%I(%s); $wrapper$',
      r.proname, r.arguments, r.result_type, r.proname, coalesce(v_call_args, '')
    );
    execute v_wrapper;

    execute format('revoke execute on function private._secure_%I(%s) from public, anon, authenticated',
      r.proname, pg_get_function_identity_arguments(r.oid));
    v_helper := r.proname = any(array[
      'is_admin','is_blocked_between','is_event_organiser_for','is_moderator',
      'is_owner','is_project_organiser_for','is_staff'
    ]);
    if v_helper then
      execute format('grant execute on function private._secure_%I(%s) to anon, authenticated',
        r.proname, pg_get_function_identity_arguments(r.oid));
      execute format('grant execute on function public.%I(%s) to anon, authenticated',
        r.proname, pg_get_function_identity_arguments(r.oid));
    else
      execute format('grant execute on function private._secure_%I(%s) to authenticated',
        r.proname, pg_get_function_identity_arguments(r.oid));
      execute format('revoke execute on function public.%I(%s) from public, anon',
        r.proname, pg_get_function_identity_arguments(r.oid));
      execute format('grant execute on function public.%I(%s) to authenticated',
        r.proname, pg_get_function_identity_arguments(r.oid));
    end if;
  end loop;
end
$block$;
