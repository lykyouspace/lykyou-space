-- Store member birthdays as fixed calendar dates, independent of visitor timezone.
update public.space_countdowns
set target_at = case member_name
  when 'WILLIAM' then '2027-02-14 00:00:00+00'::timestamptz
  when 'LEGO' then '2027-02-11 00:00:00+00'::timestamptz
  when 'TUI' then '2027-03-24 00:00:00+00'::timestamptz
  when 'NUT' then '2027-04-20 00:00:00+00'::timestamptz
  when 'HONG' then '2027-10-16 00:00:00+00'::timestamptz
end,
timezone = 'UTC',
updated_at = now()
where countdown_type = 'birthday'
  and member_name in ('WILLIAM', 'LEGO', 'TUI', 'NUT', 'HONG');
