revoke execute on function public.is_admin() from anon;
revoke execute on function public.is_staff() from anon;
revoke execute on function public.is_moderator() from anon;
revoke execute on function public.is_owner() from anon;
revoke execute on function public.is_blocked_between(uuid, uuid) from anon;
revoke execute on function public.is_event_organiser_for(uuid) from anon;
revoke execute on function public.is_project_organiser_for(uuid) from anon;
