-- Allow LYKN schedule entries to show dates with no confirmed start time.
alter table public.lykn_schedule_entries
  add column if not exists time_is_tba boolean not null default false;
