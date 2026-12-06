update public.groups
set name='LYKN Voting & Awards Team',
    description='Coordinate official voting rounds, award campaigns, music-show voting reminders and verified fan-vote guides. Share clear instructions, deadlines and progress without account sharing or spam.'
where slug='lykn-support-squad';

insert into public.group_announcements (group_id,title,body,created_by)
select g.id,v.title,v.body,g.created_by
from public.groups g
join (values
 ('lykyou-lounge','Welcome to the LYKYOU Lounge','This is the worldwide community living room. Introduce yourself, find fans with shared interests and start friendly LYKN conversations. First prompt: what brought you into the LYKN universe?'),
 ('bengaluru-lykyous','Welcome, Bengaluru LYKYOUs','Use this space to find local fan buddies, share Bengaluru event information and coordinate safe meetups or concert plans. Please keep personal contact details private in public posts.'),
 ('mumbai-lykyous','Welcome, Mumbai LYKYOUs','Connect with fans across Mumbai and nearby areas, share local event information and coordinate LYKN-related meetups or concert trips. Keep personal contact details private in public posts.'),
 ('delhi-ncr-lykyous','Welcome, Delhi NCR LYKYOUs','Connect across Delhi, Gurugram and Noida. Share event information, find concert buddies and coordinate local meetups safely. Keep personal contact details private in public posts.'),
 ('chennai-lykyous','Welcome, Chennai LYKYOUs','Meet local fans, share Chennai event information and coordinate LYKN-related meetups or concert plans. Keep personal contact details private in public posts.'),
 ('kolkata-lykyous','Welcome, Kolkata LYKYOUs','Connect with Kolkata LYKYOUs, share local fan activities and coordinate event participation or meetups safely. Keep personal contact details private in public posts.'),
 ('lykn-fan-project-hq','Start here: build a fan project','Use this group to turn ideas into organised fan projects. Share a proposal, find collaborators, divide tasks and track progress from planning to launch. Keep project updates and responsibilities in the group.'),
 ('lykn-streaming-squad','Welcome to the LYKN Streaming Squad','This is the dedicated streaming space for platform guides, comeback goals, listening parties and campaign check-ins. Check the current campaign instructions before joining a session. Check-ins record participation, not official stream counts.'),
 ('lykyou-events-crew','Welcome to the LYKYOU Events Crew','Plan online fan events, watch parties, birthdays, concert meetups and community activities. Use announcements for decisions, sessions for schedules and the member list to coordinate organisers.'),
 ('lykyou-games-club','Welcome to the LYKYOU Games Club','This group is for LYKN trivia, friendly competitions, group challenges and future team tournaments. Share game ideas and help keep every challenge welcoming.'),
 ('lykn-support-squad','Welcome to the LYKN Voting & Awards Team','Coordinate official voting rounds and award campaigns. Share verified voting guides, deadlines, reminder schedules and progress updates. Never share account passwords or ask members to hand over voting accounts.')
) as v(slug,title,body) on g.slug=v.slug
where g.created_by is not null
and not exists(select 1 from public.group_announcements a where a.group_id=g.id);
