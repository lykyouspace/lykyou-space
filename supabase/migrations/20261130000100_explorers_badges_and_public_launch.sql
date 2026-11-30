-- LYKYOU Space Explorers, founder recognition, achievements and private-beta lifecycle control.
create table if not exists public.space_settings (
  setting_key text primary key,
  setting_value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);
insert into public.space_settings(setting_key,setting_value)
values ('private_beta', '{"enabled":true,"ended_at":null}'::jsonb)
on conflict(setting_key) do nothing;

create table if not exists public.badge_catalog (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null default 'award',
  category text not null default 'community',
  is_permanent boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  badge_id text not null references public.badge_catalog(id) on delete restrict,
  awarded_by uuid references auth.users(id) on delete set null,
  awarded_at timestamptz not null default now(),
  award_note text not null default '',
  unique(user_id,badge_id)
);
create index if not exists user_badges_user_awarded_idx on public.user_badges(user_id,awarded_at desc);

insert into public.badge_catalog(id,name,description,icon,category,is_permanent) values
('space_founder','LYKYOU Space Founder','Created and founded LYKYOU Space.','crown','founder',true),
('founding_explorer','Founding Explorer','Helped test and shape LYKYOU Space before its public launch.','rocket','beta',true),
('mission_master','Mission Master','Completed community missions.','clipboard-check','missions',false),
('community_spark','Community Spark','A consistently positive and active community presence.','sparkles','community',false),
('idea_machine','Idea Machine','Shared useful ideas that helped improve the community.','lightbulb','contribution',false),
('creative_lykyou','Creative LYKYOU','Shared creative fandom contributions.','palette','contribution',false),
('conversation_starter','Conversation Starter','Started discussions that brought LYKYOUs together.','messages-square','community',false),
('helping_hand','Helping Hand','Helped and welcomed fellow LYKYOUs.','heart-handshake','community',false),
('ultimate_william_bias','Ultimate WILLIAM Bias','Consistent meaningful contributions to WILLIAM-focused fandom spaces.','star','bias',false),
('ultimate_lego_bias','Ultimate LEGO Bias','Consistent meaningful contributions to LEGO-focused fandom spaces.','star','bias',false),
('ultimate_nut_bias','Ultimate NUT Bias','Consistent meaningful contributions to NUT-focused fandom spaces.','star','bias',false),
('ultimate_hong_bias','Ultimate HONG Bias','Consistent meaningful contributions to HONG-focused fandom spaces.','star','bias',false),
('ultimate_tui_bias','Ultimate TUI Bias','Consistent meaningful contributions to TUI-focused fandom spaces.','star','bias',false)
on conflict(id) do update set name=excluded.name,description=excluded.description,icon=excluded.icon,category=excluded.category,is_permanent=excluded.is_permanent;

alter table public.space_settings enable row level security;
alter table public.badge_catalog enable row level security;
alter table public.user_badges enable row level security;
grant select on public.space_settings,public.badge_catalog,public.user_badges to anon,authenticated;
grant insert,delete on public.user_badges to authenticated;
create policy space_settings_read_all on public.space_settings for select to anon,authenticated using(true);
create policy space_settings_admin_update on public.space_settings for update to authenticated using((select public.is_admin())) with check((select public.is_admin()));
create policy badge_catalog_read_all on public.badge_catalog for select to anon,authenticated using(is_active or (select public.is_admin()));
create policy user_badges_read_all on public.user_badges for select to anon,authenticated using(true);
create policy user_badges_admin_manage on public.user_badges for all to authenticated using((select public.is_admin())) with check((select public.is_admin()));

-- Founder recognition is permanently attached to the original owner account.
insert into public.user_badges(user_id,badge_id,award_note)
select sr.user_id,'space_founder','Original creator and owner of LYKYOU Space'
from public.staff_roles sr where sr.role='owner' and sr.active=true
on conflict(user_id,badge_id) do nothing;

create or replace function public.end_private_beta_and_open_space()
returns void language plpgsql security definer set search_path=''
as $$
begin
 if not exists(select 1 from public.staff_roles where user_id=auth.uid() and active=true and role='owner') then
   raise exception 'Only the Space owner can open the public community' using errcode='42501';
 end if;
 update public.space_settings set setting_value=jsonb_build_object('enabled',false,'ended_at',now()),updated_at=now(),updated_by=auth.uid()
 where setting_key='private_beta';
 if not found then
   insert into public.space_settings(setting_key,setting_value,updated_by)
   values('private_beta',jsonb_build_object('enabled',false,'ended_at',now()),auth.uid());
 end if;
end $$;
revoke all on function public.end_private_beta_and_open_space() from public,anon;
grant execute on function public.end_private_beta_and_open_space() to authenticated;

create or replace function public.grant_beta_tester_access(p_application_id uuid)
returns uuid language plpgsql security definer set search_path=''
as $$
declare v_user_id uuid; v_email text;
begin
 if not public.is_admin() then raise exception 'Only admins can grant Explorer access' using errcode='42501'; end if;
 select lower(a.email) into v_email from public.beta_applications a where a.id=p_application_id and a.status='selected';
 if v_email is null then raise exception 'Select this application before granting Explorer access' using errcode='22023'; end if;
 select u.id into v_user_id from auth.users u where lower(u.email)=v_email order by u.created_at desc limit 1;
 if v_user_id is null then raise exception 'No LYKYOU Space account exists for this application email yet. Send the registration link and ask the applicant to use the same email.' using errcode='P0002'; end if;
 if not exists(select 1 from public.profiles p where p.id=v_user_id) then raise exception 'The matching account profile is not ready yet. Try again shortly.' using errcode='P0002'; end if;
 insert into public.beta_tester_access(user_id,application_id,access_status,granted_by,granted_at,ended_at)
 values(v_user_id,p_application_id,'active',auth.uid(),now(),null)
 on conflict(user_id) do update set application_id=excluded.application_id,access_status='active',granted_by=excluded.granted_by,granted_at=now(),ended_at=null;
 insert into public.user_badges(user_id,badge_id,awarded_by,award_note)
 values(v_user_id,'founding_explorer',auth.uid(),'Selected as an original LYKYOU Space Explorer')
 on conflict(user_id,badge_id) do nothing;
 insert into public.admin_audit_logs(actor_id,action,target_type,target_id,details)
 values(auth.uid(),'explorer_access_granted','beta_application',p_application_id,jsonb_build_object('user_id',v_user_id));
 return v_user_id;
end $$;
revoke all on function public.grant_beta_tester_access(uuid) from public,anon;
grant execute on function public.grant_beta_tester_access(uuid) to authenticated;
