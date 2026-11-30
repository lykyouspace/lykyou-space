-- Make future public tables secure by default: enable RLS and apply the
-- restrictive private-beta guard unless the table is explicitly public or
-- belongs to the purpose-built Explorer application workflow.

create or replace function public.rls_auto_enable()
returns event_trigger
language plpgsql
security definer
set search_path = 'pg_catalog'
as $$
declare
  cmd record;
  tbl name;
begin
  for cmd in
    select *
      from pg_catalog.pg_event_trigger_ddl_commands()
     where command_tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
       and object_type in ('table', 'partitioned table')
  loop
    if cmd.schema_name = 'public' then
      begin
        select c.relname
          into tbl
          from pg_catalog.pg_class c
         where c.oid = cmd.objid;

        execute format(
          'alter table if exists %I.%I enable row level security',
          cmd.schema_name,
          tbl
        );

        if tbl::text not in (
          'space_settings',
          'badge_catalog',
          'beta_applications',
          'beta_tester_access',
          'beta_feedback',
          'beta_test_tasks',
          'beta_task_completions',
          'beta_known_issues',
          'beta_release_notes',
          'beta_feedback_admin_notes',
          'beta_exit_surveys'
        ) then
          execute format(
            'drop policy if exists private_beta_access_guard on %I.%I',
            cmd.schema_name,
            tbl
          );
          execute format(
            'create policy private_beta_access_guard on %I.%I as restrictive for all to anon, authenticated using ((select public.has_private_beta_site_access())) with check ((select public.has_private_beta_site_access()))',
            cmd.schema_name,
            tbl
          );
        end if;

        raise log 'rls_auto_enable: RLS and private-beta guard checked for %.%', cmd.schema_name, tbl;
      exception
        when others then
          raise log 'rls_auto_enable: failed for %: %', cmd.object_identity, sqlerrm;
      end;
    else
      raise log 'rls_auto_enable: skipped non-public object % in schema %', cmd.object_identity, cmd.schema_name;
    end if;
  end loop;
end;
$$;

revoke all on function public.rls_auto_enable() from public, anon, authenticated;

update public.badge_catalog
   set description = 'Automatically awarded after completing five distinct Explorer missions.'
 where id = 'mission_master';

update public.badge_catalog
   set description = 'Automatically awarded after receiving likes from at least 12 different LYKYOUs across four published posts.'
 where id = 'community_spark';

update public.badge_catalog
   set description = 'Automatically awarded after receiving comments from at least eight different LYKYOUs across three published posts.'
 where id = 'conversation_starter';
