update public.group_quest_bank
set description = case
  when cadence='daily' then 'Think of one LYKN moment, song or performance you enjoyed today. Take part in a group discussion or share a thought if you feel like it. No screenshots, links or proof are needed.'
  when cadence='weekly' then 'Contribute once this week: join a group discussion, share an idea, help with a task, or take part in a team activity. No evidence submission is required.'
  else description
end
where title in ('Daily fandom moment','Weekly team spark');

create or replace function private.seed_default_group_quests()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.slug <> 'lykn-streaming-squad' then
    insert into public.group_quest_bank(group_id,title,description,quest_kind,cadence,xp_reward,created_by,is_active)
    values
      (new.id,'Daily fandom moment','Think of one LYKN moment, song or performance you enjoyed today. Take part in a group discussion or share a thought if you feel like it. No screenshots, links or proof are needed.','participation','daily',3,new.created_by,true),
      (new.id,'Weekly team spark','Contribute once this week: join a group discussion, share an idea, help with a task, or take part in a team activity. No evidence submission is required.','participation','weekly',10,new.created_by,true);
  end if;
  return new;
end
$function$;

revoke all on function private.seed_default_group_quests() from public, anon, authenticated;
drop trigger if exists groups_seed_default_quests on public.groups;
create trigger groups_seed_default_quests
after insert on public.groups
for each row execute function private.seed_default_group_quests();
