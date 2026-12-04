create or replace function private.get_space_resource_metrics()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_database_bytes bigint;
  v_storage_bytes bigint;
  v_storage_objects bigint;
  v_storage_by_bucket jsonb;
begin
  if auth.uid() is null or not public.is_owner() then
    raise exception 'Only the Space owner can view resource metrics.';
  end if;

  select pg_database_size(current_database()) into v_database_bytes;

  select
    coalesce(sum(case when (metadata->>'size') ~ '^[0-9]+$' then (metadata->>'size')::bigint else 0 end),0),
    count(*)
  into v_storage_bytes, v_storage_objects
  from storage.objects;

  select coalesce(
    jsonb_agg(jsonb_build_object('bucket',bucket_id,'objects',object_count,'bytes',bytes) order by bucket_id),
    '[]'::jsonb
  )
  into v_storage_by_bucket
  from (
    select bucket_id,
      count(*) as object_count,
      coalesce(sum(case when (metadata->>'size') ~ '^[0-9]+$' then (metadata->>'size')::bigint else 0 end),0) as bytes
    from storage.objects
    group by bucket_id
  ) bucket_usage;

  return jsonb_build_object(
    'database_bytes',v_database_bytes,
    'database_limit_bytes',524288000,
    'storage_bytes',v_storage_bytes,
    'storage_limit_bytes',1073741824,
    'storage_objects',v_storage_objects,
    'storage_by_bucket',v_storage_by_bucket,
    'measured_at',now()
  );
end
$function$;

revoke all on function private.get_space_resource_metrics() from public, anon, authenticated;
grant execute on function private.get_space_resource_metrics() to authenticated;

create or replace function public.get_space_resource_metrics()
returns jsonb
language sql
security invoker
set search_path = ''
as $function$
  select private.get_space_resource_metrics();
$function$;

revoke all on function public.get_space_resource_metrics() from public, anon;
grant execute on function public.get_space_resource_metrics() to authenticated;
