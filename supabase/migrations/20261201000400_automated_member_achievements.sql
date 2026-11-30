-- Automate achievements that can be tied to reviewed or genuinely engaged
-- activity. Keep Helping Hand staff-curated because thanks/support quality
-- cannot be reliably inferred from raw comment counts.

create or replace function private.award_bias_badges_from_engagement(p_author_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
  v_likers integer;
  v_liked_posts integer;
  v_commenters integer;
  v_commented_posts integer;
begin
  if p_author_id is null then
    return;
  end if;

  for v in
    select *
      from (values
        ('#BiasWILLIAM', 'ultimate_william_bias'),
        ('#BiasLEGO', 'ultimate_lego_bias'),
        ('#BiasNUT', 'ultimate_nut_bias'),
        ('#BiasHONG', 'ultimate_hong_bias'),
        ('#BiasTUI', 'ultimate_tui_bias')
      ) as badges(tag, badge_id)
  loop
    select count(distinct l.user_id), count(distinct p.id)
      into v_likers, v_liked_posts
      from public.posts p
      join public.post_likes l on l.post_id = p.id
     where p.author_id = p_author_id
       and p.status = 'published'
       and p.body ~* '(^|[[:space:]])#BiasCorner([[:space:]]|$)'
       and p.body ~* ('(^|[[:space:]])' || v.tag || '([[:space:]]|$)')
       and l.user_id <> p_author_id;

    select count(distinct c.author_id), count(distinct c.post_id)
      into v_commenters, v_commented_posts
      from public.posts p
      join public.comments c on c.post_id = p.id
     where p.author_id = p_author_id
       and p.status = 'published'
       and p.body ~* '(^|[[:space:]])#BiasCorner([[:space:]]|$)'
       and p.body ~* ('(^|[[:space:]])' || v.tag || '([[:space:]]|$)')
       and c.status = 'published'
       and c.author_id <> p_author_id;

    if v_likers >= 8 and v_liked_posts >= 3
       and v_commenters >= 4 and v_commented_posts >= 2 then
      insert into public.user_badges(user_id, badge_id, award_note)
      values (
        p_author_id,
        v.badge_id,
        'Earned through sustained, distinct-member engagement on this member’s Bias Corner posts'
      )
      on conflict (user_id, badge_id) do nothing;
    end if;
  end loop;
end;
$$;

create or replace function private.award_bias_badges_after_like()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_author uuid;
begin
  select p.author_id into v_author
    from public.posts p
   where p.id = new.post_id
     and p.status = 'published';
  perform private.award_bias_badges_from_engagement(v_author);
  return new;
end;
$$;

create or replace function private.award_bias_badges_after_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_author uuid;
begin
  if new.status <> 'published' then
    return new;
  end if;
  select p.author_id into v_author
    from public.posts p
   where p.id = new.post_id
     and p.status = 'published';
  perform private.award_bias_badges_from_engagement(v_author);
  return new;
end;
$$;

revoke all on function private.award_bias_badges_from_engagement(uuid) from public, anon, authenticated;
revoke all on function private.award_bias_badges_after_like() from public, anon, authenticated;
revoke all on function private.award_bias_badges_after_comment() from public, anon, authenticated;

drop trigger if exists award_bias_badges_after_like on public.post_likes;
create trigger award_bias_badges_after_like
after insert on public.post_likes
for each row execute function private.award_bias_badges_after_like();

drop trigger if exists award_bias_badges_after_comment on public.comments;
create trigger award_bias_badges_after_comment
after insert or update of status on public.comments
for each row execute function private.award_bias_badges_after_comment();

-- Creative LYKYOU is earned after three distinct fan projects are approved
-- and published by staff.
create or replace function private.award_creative_lykyou_badge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if new.status <> 'published' then
    return new;
  end if;

  select count(distinct p.id)
    into v_count
    from public.projects p
   where p.owner_id = new.owner_id
     and p.status = 'published';

  if v_count >= 3 then
    insert into public.user_badges(user_id, badge_id, award_note)
    values (
      new.owner_id,
      'creative_lykyou',
      'Had three distinct fan projects approved and published in LYKYOU Space'
    )
    on conflict (user_id, badge_id) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function private.award_creative_lykyou_badge() from public, anon, authenticated;
drop trigger if exists award_creative_lykyou_after_project_publish on public.projects;
create trigger award_creative_lykyou_after_project_publish
after insert or update of status on public.projects
for each row execute function private.award_creative_lykyou_badge();

-- Idea Machine is earned when three distinct member suggestions are accepted
-- into the plan or marked fixed by an admin.
create or replace function private.award_idea_machine_badge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if new.category <> 'suggestion' or new.status not in ('planned', 'fixed') then
    return new;
  end if;

  select count(distinct f.id)
    into v_count
    from public.beta_feedback f
   where f.tester_id = new.tester_id
     and f.category = 'suggestion'
     and f.status in ('planned', 'fixed');

  if v_count >= 3 then
    insert into public.user_badges(user_id, badge_id, award_note)
    values (
      new.tester_id,
      'idea_machine',
      'Submitted three distinct suggestions that were accepted into the plan or implemented'
    )
    on conflict (user_id, badge_id) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function private.award_idea_machine_badge() from public, anon, authenticated;
drop trigger if exists award_idea_machine_after_suggestion_review on public.beta_feedback;
create trigger award_idea_machine_after_suggestion_review
after insert or update of status on public.beta_feedback
for each row execute function private.award_idea_machine_badge();

-- Keep the manual award endpoint for the one achievement that requires human
-- judgement. All other contribution badges now have measurable award rules.
create or replace function public.admin_award_member_badge(
  p_user_id uuid,
  p_badge_id text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can award curated community badges' using errcode = '42501';
  end if;

  if p_badge_id <> 'helping_hand' then
    raise exception 'This badge is reserved for its dedicated award process' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.profiles p where p.id = p_user_id
  ) then
    raise exception 'Member profile not found' using errcode = 'P0002';
  end if;

  insert into public.user_badges(user_id, badge_id, awarded_by, award_note)
  values (p_user_id, p_badge_id, auth.uid(), left(coalesce(p_note, ''), 500))
  on conflict (user_id, badge_id) do nothing;
end;
$$;

revoke all on function public.admin_award_member_badge(uuid, text, text) from public, anon;
grant execute on function public.admin_award_member_badge(uuid, text, text) to authenticated;

update public.badge_catalog
   set description = 'Automatically awarded after three distinct fan projects are approved and published.'
 where id = 'creative_lykyou';

update public.badge_catalog
   set description = 'Automatically awarded after three suggestions are accepted into the plan or implemented.'
 where id = 'idea_machine';

update public.badge_catalog
   set description = 'Staff-curated recognition for welcoming, supporting and helping fellow LYKYOUs.'
 where id = 'helping_hand';

update public.badge_catalog
   set description = 'Automatically awarded after at least eight different LYKYOUs like three Bias Corner posts and at least four different LYKYOUs comment on two of them.'
 where id in (
   'ultimate_william_bias',
   'ultimate_lego_bias',
   'ultimate_nut_bias',
   'ultimate_hong_bias',
   'ultimate_tui_bias'
 );

create index if not exists beta_feedback_tester_category_status_idx
  on public.beta_feedback(tester_id, category, status);
create index if not exists projects_owner_status_idx
  on public.projects(owner_id, status);
