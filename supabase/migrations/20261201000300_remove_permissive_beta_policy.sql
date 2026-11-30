-- Remove the old permissive private-beta policy. The site gate must be
-- restrictive: Explorers should retain the same row-level permissions as
-- ordinary members, not receive blanket CRUD access to every public table.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.has_private_beta_site_access()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select setting_value ->> 'enabled' = 'false'
       from public.space_settings
      where setting_key = 'private_beta') is true
    or exists (
      select 1
        from public.beta_tester_access b
       where b.user_id = (select auth.uid())
         and b.access_status = 'active'
    )
    or exists (
      select 1
        from public.staff_roles s
       where s.user_id = (select auth.uid())
         and s.active = true
         and s.role in ('owner', 'admin')
    );
$$;

revoke all on function private.has_private_beta_site_access() from public;
grant execute on function private.has_private_beta_site_access() to anon, authenticated;

-- Remove the broad permissive policies from all public tables.
do $$
declare
  p record;
begin
  for p in
    select tablename
      from pg_policies
     where schemaname = 'public'
       and policyname = 'private_beta_site_access'
  loop
    execute format(
      'drop policy if exists private_beta_site_access on public.%I',
      p.tablename
    );
  end loop;
end
$$;

-- Repoint the restrictive gate policies to the non-exposed helper schema.
do $$
declare
  p record;
begin
  for p in
    select tablename
      from pg_policies
     where schemaname = 'public'
       and policyname = 'private_beta_access_guard'
  loop
    execute format(
      'drop policy if exists private_beta_access_guard on public.%I',
      p.tablename
    );
    execute format(
      'create policy private_beta_access_guard on public.%I as restrictive for all to anon, authenticated using ((select private.has_private_beta_site_access())) with check ((select private.has_private_beta_site_access()))',
      p.tablename
    );
  end loop;
end
$$;

-- Future public tables receive the same secure-by-default guard.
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
        select c.relname into tbl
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
            'create policy private_beta_access_guard on %I.%I as restrictive for all to anon, authenticated using ((select private.has_private_beta_site_access())) with check ((select private.has_private_beta_site_access()))',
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

-- This helper is only used by authenticated RLS policies, never by anon.
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- The public-schema helper is no longer used by policies or application RPCs.
revoke all on function public.has_private_beta_site_access() from public, anon, authenticated;
drop function public.has_private_beta_site_access();
