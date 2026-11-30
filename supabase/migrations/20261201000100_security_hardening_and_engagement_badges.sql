-- Harden private-beta database access and add contribution-based achievements.
-- Restrictive policies are ANDed with existing policies, closing the bypass
-- created when a permissive "private beta" policy sits beside public policies.

create or replace function public.has_private_beta_site_access()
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

revoke all on function public.has_private_beta_site_access() from public;
grant execute on function public.has_private_beta_site_access() to anon, authenticated;

-- Enforce the site-wide private beta at the database layer as well as the UI.
-- Beta application submission, the public gate setting, badge catalogue and
-- dedicated beta workflow tables keep their existing purpose-built policies.
do $$
declare
  t record;
begin
  for t in
    select tablename
      from pg_tables
     where schemaname = 'public'
       and tablename not in (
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
       )
  loop
    execute format(
      'drop policy if exists private_beta_access_guard on public.%I',
      t.tablename
    );
    execute format(
      'create policy private_beta_access_guard on public.%I as restrictive for all to anon, authenticated using ((select public.has_private_beta_site_access())) with check ((select public.has_private_beta_site_access()))',
      t.tablename
    );
  end loop;
end
$$;

-- Trigger-only SECURITY DEFINER functions must never be callable as API RPCs.
revoke all on function public.award_mission_master_badge() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

-- Mission Master counts distinct missions, not duplicate completion rows.
create or replace function public.award_mission_master_badge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if new.status = 'completed' then
    select count(distinct c.task_id)
      into v_count
      from public.beta_task_completions c
     where c.tester_id = new.tester_id
       and c.status = 'completed';

    if v_count >= 5 then
      insert into public.user_badges(user_id, badge_id, award_note)
      values (
        new.tester_id,
        'mission_master',
        'Completed five distinct LYKYOU Space Explorer missions'
      )
      on conflict (user_id, badge_id) do nothing;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists award_mission_master_after_completion on public.beta_task_completions;
create trigger award_mission_master_after_completion
after insert or update of status on public.beta_task_completions
for each row execute function public.award_mission_master_badge();

-- Community Spark: 12 distinct people have liked posts across at least 4
-- different published posts by this member. Self-likes do not count.
create or replace function public.award_community_spark_badge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_author uuid;
  v_people integer;
  v_posts integer;
begin
  select p.author_id into v_author
    from public.posts p
   where p.id = new.post_id
     and p.status = 'published';

  if v_author is null or v_author = new.user_id then
    return new;
  end if;

  select count(distinct l.user_id), count(distinct l.post_id)
    into v_people, v_posts
    from public.post_likes l
    join public.posts p on p.id = l.post_id
   where p.author_id = v_author
     and p.status = 'published'
     and l.user_id <> v_author;

  if v_people >= 12 and v_posts >= 4 then
    insert into public.user_badges(user_id, badge_id, award_note)
    values (
      v_author,
      'community_spark',
      'Received likes from at least 12 different LYKYOUs across four published posts'
    )
    on conflict (user_id, badge_id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function public.award_community_spark_badge() from public, anon, authenticated;
drop trigger if exists award_community_spark_after_like on public.post_likes;
create trigger award_community_spark_after_like
after insert on public.post_likes
for each row execute function public.award_community_spark_badge();

-- Conversation Starter: at least 8 distinct members have commented on at
-- least 3 different published posts by this member. Self-comments do not count.
create or replace function public.award_conversation_starter_badge()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_author uuid;
  v_people integer;
  v_posts integer;
begin
  if new.status <> 'published' then
    return new;
  end if;

  select p.author_id into v_author
    from public.posts p
   where p.id = new.post_id
     and p.status = 'published';

  if v_author is null or v_author = new.author_id then
    return new;
  end if;

  select count(distinct c.author_id), count(distinct c.post_id)
    into v_people, v_posts
    from public.comments c
    join public.posts p on p.id = c.post_id
   where p.author_id = v_author
     and p.status = 'published'
     and c.status = 'published'
     and c.author_id <> v_author;

  if v_people >= 8 and v_posts >= 3 then
    insert into public.user_badges(user_id, badge_id, award_note)
    values (
      v_author,
      'conversation_starter',
      'Received comments from at least eight different LYKYOUs across three published posts'
    )
    on conflict (user_id, badge_id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function public.award_conversation_starter_badge() from public, anon, authenticated;
drop trigger if exists award_conversation_starter_after_comment on public.comments;
create trigger award_conversation_starter_after_comment
after insert or update of status on public.comments
for each row execute function public.award_conversation_starter_badge();

-- The two engagement badges are automated; the remaining contribution and
-- bias badges stay curated to avoid rewarding spam or keyword repetition.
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

  if p_badge_id in (
    'space_founder',
    'founding_explorer',
    'mission_master',
    'community_spark',
    'conversation_starter'
  ) then
    raise exception 'This badge is reserved for its automatic award process' using errcode = '22023';
  end if;

  if not exists (
    select 1
      from public.badge_catalog
     where id = p_badge_id
       and is_active = true
  ) then
    raise exception 'Badge not found or inactive' using errcode = '22023';
  end if;

  insert into public.user_badges(user_id, badge_id, awarded_by, award_note)
  values (p_user_id, p_badge_id, auth.uid(), left(coalesce(p_note, ''), 500))
  on conflict (user_id, badge_id) do nothing;
end;
$$;

revoke all on function public.admin_award_member_badge(uuid, text, text) from public, anon;
grant execute on function public.admin_award_member_badge(uuid, text, text) to authenticated;

create index if not exists posts_author_status_idx on public.posts(author_id, status);
create index if not exists comments_post_status_author_idx on public.comments(post_id, status, author_id);
create index if not exists post_likes_user_post_idx on public.post_likes(user_id, post_id);
