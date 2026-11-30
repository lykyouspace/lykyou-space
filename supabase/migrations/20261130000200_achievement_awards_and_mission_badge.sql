-- Award the mission badge from real completed Explorer missions, not clicks or post volume.
create or replace function public.award_mission_master_badge()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_count integer;
begin
 if new.status='completed' and (tg_op='INSERT' or old.status is distinct from 'completed') then
   select count(*) into v_count from public.beta_task_completions c where c.tester_id=new.tester_id and c.status='completed';
   if v_count>=5 then
     insert into public.user_badges(user_id,badge_id,award_note)
     values(new.tester_id,'mission_master','Completed five published LYKYOU Space Explorer missions')
     on conflict(user_id,badge_id) do nothing;
   end if;
 end if;
 return new;
end $$;
drop trigger if exists award_mission_master_after_completion on public.beta_task_completions;
create trigger award_mission_master_after_completion
after insert or update of status on public.beta_task_completions
for each row execute function public.award_mission_master_badge();

create or replace function public.admin_award_member_badge(p_user_id uuid,p_badge_id text,p_note text default '')
returns void language plpgsql security definer set search_path=''
as $$
begin
 if not public.is_admin() then raise exception 'Only admins can award curated community badges' using errcode='42501'; end if;
 if p_badge_id in ('space_founder','founding_explorer','mission_master') then
   raise exception 'This badge is reserved for its dedicated award process' using errcode='22023';
 end if;
 if not exists(select 1 from public.badge_catalog where id=p_badge_id and is_active=true) then
   raise exception 'Badge not found or inactive' using errcode='22023';
 end if;
 insert into public.user_badges(user_id,badge_id,awarded_by,award_note)
 values(p_user_id,p_badge_id,auth.uid(),left(coalesce(p_note,''),500))
 on conflict(user_id,badge_id) do nothing;
end $$;
revoke all on function public.admin_award_member_badge(uuid,text,text) from public,anon;
grant execute on function public.admin_award_member_badge(uuid,text,text) to authenticated;