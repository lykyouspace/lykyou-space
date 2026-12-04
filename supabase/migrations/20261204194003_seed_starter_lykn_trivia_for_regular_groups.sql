-- Seed a small, reusable LYKN starter-trivia bank for each regular group.
-- Questions are text-only and use member/track details already supplied for LYKYOU Space.
do $$
declare
  g record;
  v_quest_id uuid;
begin
  for g in
    select id, created_by
    from public.groups
    where slug <> 'lykn-streaming-squad'
  loop
    if not exists (
      select 1 from public.group_quest_bank
      where group_id=g.id and title='LYKN Starter Trivia'
    ) then
      insert into public.group_quest_bank(group_id,title,description,quest_kind,cadence,xp_reward,created_by,is_active)
      values(g.id,'LYKN Starter Trivia','A rotating starter quiz about LYKN members, birthdays and releases. New questions can be added by group organisers after checking the source.','quiz','daily',15,g.created_by,true)
      returning id into v_quest_id;

      insert into public.group_quest_questions(quest_id,prompt,options,correct_option,explanation,display_order)
      values
      (v_quest_id,'What is the name of LYKN’s fandom?',jsonb_build_array('LYKYOU','LYKNers','LYKStars','LYKFriends'),0,'LYKN’s fandom is called LYKYOU.',1),
      (v_quest_id,'How many members are in LYKN?',jsonb_build_array('Four','Five','Six','Seven'),1,'LYKN has five members: WILLIAM, LEGO, NUT, HONG and TUI.',2),
      (v_quest_id,'Which member celebrates a birthday on 14 February?',jsonb_build_array('NUT','HONG','WILLIAM','TUI'),2,'WILLIAM’s birthday is 14 February.',3),
      (v_quest_id,'Which member celebrates a birthday on 11 February?',jsonb_build_array('LEGO','WILLIAM','TUI','HONG'),0,'LEGO’s birthday is 11 February.',4),
      (v_quest_id,'Which member celebrates a birthday on 20 April?',jsonb_build_array('TUI','NUT','LEGO','WILLIAM'),1,'NUT’s birthday is 20 April.',5),
      (v_quest_id,'Which member celebrates a birthday on 24 March?',jsonb_build_array('HONG','WILLIAM','TUI','NUT'),2,'TUI’s birthday is 24 March.',6),
      (v_quest_id,'Which member celebrates a birthday on 16 October?',jsonb_build_array('HONG','LEGO','NUT','TUI'),0,'HONG’s birthday is 16 October.',7),
      (v_quest_id,'Which member’s solo release is “LET’S GO” under the name HONGSHI?',jsonb_build_array('HONG','NUT','LEGO','WILLIAM'),0,'LET’S GO is HONGSHI’s solo release.',8),
      (v_quest_id,'Which member’s solo release is “TASTY” under the name NUTDAN?',jsonb_build_array('NUT','TUI','HONG','LEGO'),0,'TASTY is NUTDAN’s solo release.',9),
      (v_quest_id,'Who released the solo track “FLASHBACK”?',jsonb_build_array('LEGO','WILLIAM','TUI','HONG'),1,'FLASHBACK is WILLIAM’s solo release.',10),
      (v_quest_id,'Who released the solo track “BLOOM”?',jsonb_build_array('TUI','NUT','WILLIAM','LEGO'),0,'BLOOM is TUI’s solo release.',11),
      (v_quest_id,'Who released the solo track “RICH”?',jsonb_build_array('HONG','WILLIAM','LEGO','NUT'),2,'RICH is LEGO’s solo release.',12),
      (v_quest_id,'Which of these is a LYKN group song?',jsonb_build_array('MAY I?','RICH','BLOOM','TASTY'),0,'MAY I? is a LYKN group track.',13),
      (v_quest_id,'Which of these is a LYKN group song?',jsonb_build_array('FLASHBACK','NO WORRIES','LET’S GO','BLOOM'),1,'NO WORRIES is a LYKN group track.',14),
      (v_quest_id,'Which of these is a LYKN group song?',jsonb_build_array('FOREGROUND','RICH','TASTY','BLOOM'),0,'FOREGROUND is a LYKN group track.',15);
    end if;
  end loop;
end
$$;

-- New regular groups receive the same text-only starter quiz automatically.
create or replace function private.seed_default_group_quests()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_quest_id uuid;
begin
  if new.slug <> 'lykn-streaming-squad' then
    insert into public.group_quest_bank(group_id,title,description,quest_kind,cadence,xp_reward,created_by,is_active)
    values
      (new.id,'Daily fandom moment','Think of one LYKN moment, song or performance you enjoyed today. Take part in a group discussion or share a thought if you feel like it. No screenshots, links or proof are needed.','participation','daily',3,new.created_by,true),
      (new.id,'Weekly team spark','Contribute once this week: join a group discussion, share an idea, help with a task, or take part in a team activity. No evidence submission is required.','participation','weekly',10,new.created_by,true);
    insert into public.group_quest_bank(group_id,title,description,quest_kind,cadence,xp_reward,created_by,is_active)
    values(new.id,'LYKN Starter Trivia','A rotating starter quiz about LYKN members, birthdays and releases. New questions can be added by group organisers after checking the source.','quiz','daily',15,new.created_by,true)
    returning id into v_quest_id;

    insert into public.group_quest_questions(quest_id,prompt,options,correct_option,explanation,display_order)
    values
      (v_quest_id,'What is the name of LYKN’s fandom?',jsonb_build_array('LYKYOU','LYKNers','LYKStars','LYKFriends'),0,'LYKN’s fandom is called LYKYOU.',1),
      (v_quest_id,'How many members are in LYKN?',jsonb_build_array('Four','Five','Six','Seven'),1,'LYKN has five members: WILLIAM, LEGO, NUT, HONG and TUI.',2),
      (v_quest_id,'Which member celebrates a birthday on 14 February?',jsonb_build_array('NUT','HONG','WILLIAM','TUI'),2,'WILLIAM’s birthday is 14 February.',3),
      (v_quest_id,'Which member celebrates a birthday on 11 February?',jsonb_build_array('LEGO','WILLIAM','TUI','HONG'),0,'LEGO’s birthday is 11 February.',4),
      (v_quest_id,'Which member celebrates a birthday on 20 April?',jsonb_build_array('TUI','NUT','LEGO','WILLIAM'),1,'NUT’s birthday is 20 April.',5),
      (v_quest_id,'Which member celebrates a birthday on 24 March?',jsonb_build_array('HONG','WILLIAM','TUI','NUT'),2,'TUI’s birthday is 24 March.',6),
      (v_quest_id,'Which member celebrates a birthday on 16 October?',jsonb_build_array('HONG','LEGO','NUT','TUI'),0,'HONG’s birthday is 16 October.',7),
      (v_quest_id,'Which member’s solo release is “LET’S GO” under the name HONGSHI?',jsonb_build_array('HONG','NUT','LEGO','WILLIAM'),0,'LET’S GO is HONGSHI’s solo release.',8),
      (v_quest_id,'Which member’s solo release is “TASTY” under the name NUTDAN?',jsonb_build_array('NUT','TUI','HONG','LEGO'),0,'TASTY is NUTDAN’s solo release.',9),
      (v_quest_id,'Who released the solo track “FLASHBACK”?',jsonb_build_array('LEGO','WILLIAM','TUI','HONG'),1,'FLASHBACK is WILLIAM’s solo release.',10),
      (v_quest_id,'Who released the solo track “BLOOM”?',jsonb_build_array('TUI','NUT','WILLIAM','LEGO'),0,'BLOOM is TUI’s solo release.',11),
      (v_quest_id,'Who released the solo track “RICH”?',jsonb_build_array('HONG','WILLIAM','LEGO','NUT'),2,'RICH is LEGO’s solo release.',12),
      (v_quest_id,'Which of these is a LYKN group song?',jsonb_build_array('MAY I?','RICH','BLOOM','TASTY'),0,'MAY I? is a LYKN group track.',13),
      (v_quest_id,'Which of these is a LYKN group song?',jsonb_build_array('FLASHBACK','NO WORRIES','LET’S GO','BLOOM'),1,'NO WORRIES is a LYKN group track.',14),
      (v_quest_id,'Which of these is a LYKN group song?',jsonb_build_array('FOREGROUND','RICH','TASTY','BLOOM'),0,'FOREGROUND is a LYKN group track.',15);
  end if;
  return new;
end
$function$;

revoke all on function private.seed_default_group_quests() from public, anon, authenticated;
