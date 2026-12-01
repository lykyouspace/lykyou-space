-- Private text messaging for LYKYOU Space.
-- Messages expire after 30 days. A saved message is a separate personal copy.

create table if not exists public.private_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  recipient_read_at timestamptz,
  constraint private_messages_not_self check (sender_id <> recipient_id)
);

create index if not exists private_messages_sender_created_idx
  on public.private_messages (sender_id, created_at desc);
create index if not exists private_messages_recipient_created_idx
  on public.private_messages (recipient_id, created_at desc);

create table if not exists public.private_saved_messages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  original_message_id uuid not null,
  sender_id uuid not null references auth.users(id) on delete cascade,
  sender_username text not null,
  sender_display_name text not null,
  body text not null check (char_length(trim(body)) between 1 and 2000),
  original_created_at timestamptz not null,
  saved_at timestamptz not null default now(),
  constraint private_saved_messages_unique_copy unique (owner_id, original_message_id)
);

create index if not exists private_saved_messages_owner_saved_idx
  on public.private_saved_messages (owner_id, saved_at desc);

alter table public.private_messages enable row level security;
revoke update on table public.private_messages from authenticated;
grant update (recipient_read_at) on table public.private_messages to authenticated;
alter table public.private_saved_messages enable row level security;

drop policy if exists private_messages_participant_read on public.private_messages;
create policy private_messages_participant_read on public.private_messages
  for select to authenticated
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists private_messages_sender_insert on public.private_messages;
create policy private_messages_sender_insert on public.private_messages
  for insert to authenticated
  with check (
    auth.uid() = sender_id
    and recipient_id <> auth.uid()
    and exists (select 1 from public.profiles p where p.id = recipient_id)
    and not public.is_blocked_between(auth.uid(), recipient_id)
  );

drop policy if exists private_messages_recipient_read_update on public.private_messages;
create policy private_messages_recipient_read_update on public.private_messages
  for update to authenticated
  using (auth.uid() = recipient_id)
  with check (
    auth.uid() = recipient_id
    and sender_id <> auth.uid()
    and recipient_id = auth.uid()
  );

drop policy if exists private_saved_messages_owner_read on public.private_saved_messages;
create policy private_saved_messages_owner_read on public.private_saved_messages
  for select to authenticated using (auth.uid() = owner_id);

drop policy if exists private_saved_messages_owner_insert on public.private_saved_messages;
create policy private_saved_messages_owner_insert on public.private_saved_messages
  for insert to authenticated
  with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.private_messages m
      where m.id = original_message_id
        and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
        and m.body = private_saved_messages.body
        and m.sender_id = private_saved_messages.sender_id
        and m.created_at = private_saved_messages.original_created_at
        and private_saved_messages.sender_username = (select p.username from public.profiles p where p.id = m.sender_id)
        and private_saved_messages.sender_display_name = (select p.display_name from public.profiles p where p.id = m.sender_id)
    )
  );

drop policy if exists private_saved_messages_owner_delete on public.private_saved_messages;
create policy private_saved_messages_owner_delete on public.private_saved_messages
  for delete to authenticated using (auth.uid() = owner_id);

-- Explicitly retain the private-beta access gate on both new exposed tables.
drop policy if exists private_beta_access_guard on public.private_messages;
create policy private_beta_access_guard on public.private_messages
  as restrictive for all to authenticated
  using ((select private.has_private_beta_site_access()))
  with check ((select private.has_private_beta_site_access()));

drop policy if exists private_beta_access_guard on public.private_saved_messages;
create policy private_beta_access_guard on public.private_saved_messages
  as restrictive for all to authenticated
  using ((select private.has_private_beta_site_access()))
  with check ((select private.has_private_beta_site_access()));

-- The cleanup removes only expired originals. Saved copies have no FK to the
-- original row, so they remain private to the member who saved them.
create or replace function private.cleanup_expired_private_messages()
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  deleted_count bigint;
begin
  delete from public.private_messages
  where created_at < now() - interval '30 days';
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$function$;

revoke all on function private.cleanup_expired_private_messages() from public, anon, authenticated;
grant execute on function private.cleanup_expired_private_messages() to postgres;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'lykyou-space-private-message-cleanup',
  '30 2 * * *',
  'select private.cleanup_expired_private_messages();'
);
