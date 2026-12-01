-- Saved message snapshots are private to their owner. Validate the copied
-- message against the original row without requiring the other member's
-- profile to be publicly visible.
drop policy if exists private_saved_messages_owner_insert on public.private_saved_messages;
create policy private_saved_messages_owner_insert on public.private_saved_messages
  for insert to authenticated
  with check (
    auth.uid() = owner_id
    and exists (
      select 1 from public.private_messages m
      where m.id = private_saved_messages.original_message_id
        and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
        and m.body = private_saved_messages.body
        and m.sender_id = private_saved_messages.sender_id
        and m.created_at = private_saved_messages.original_created_at
    )
  );
