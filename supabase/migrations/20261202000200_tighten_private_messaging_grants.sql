-- Keep client permissions narrowly scoped; RLS further restricts each row.
revoke all privileges on table public.private_messages from authenticated;
revoke update (recipient_read_at) on table public.private_messages from authenticated;
grant select, insert on table public.private_messages to authenticated;
grant update (recipient_read_at) on table public.private_messages to authenticated;

revoke all privileges on table public.private_saved_messages from authenticated;
grant select, insert, delete on table public.private_saved_messages to authenticated;
