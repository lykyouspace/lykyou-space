-- Grant the authenticated Supabase role the table privileges required
-- by the private messaging UI. Row Level Security remains the access boundary.
grant select, insert on table public.private_messages to authenticated;
grant update (recipient_read_at) on table public.private_messages to authenticated;
grant select, insert, delete on table public.private_saved_messages to authenticated;
