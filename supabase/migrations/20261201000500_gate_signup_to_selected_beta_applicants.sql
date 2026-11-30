-- During private beta, only applicants explicitly marked selected may create accounts.
-- This is enforced inside the auth.users insert trigger, so direct Auth API calls
-- cannot bypass the signup-page guidance.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  requested_username text;
  requested_display_name text;
  private_beta_enabled boolean;
begin
  select coalesce((setting_value ->> 'enabled')::boolean, false)
    into private_beta_enabled
  from public.space_settings
  where setting_key = 'private_beta';

  if coalesce(private_beta_enabled, false)
     and not exists (
       select 1
       from public.beta_applications
       where lower(email) = lower(new.email)
         and status = 'selected'
     ) then
    raise exception 'LYKYOU Space is currently in private beta. Your application must be selected before you can create an account. Please use the same email address you applied with and wait for your invitation.';
  end if;

  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', ''));
  requested_display_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');

  if requested_username !~ '^[a-z0-9_]{3,24}$'
     or exists (select 1 from public.profiles where lower(username) = requested_username) then
    requested_username := 'fan_' || substr(replace(new.id::text, '-', ''), 1, 16);
  end if;

  if requested_display_name is null then
    requested_display_name := 'LYKYOU';
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, requested_username, left(requested_display_name, 40))
  on conflict (id) do nothing;

  return new;
end;
$function$;
