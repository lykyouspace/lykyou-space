-- Fix creator role to match group_members.member_role CHECK constraint.
create or replace function private.add_group_creator_as_owner()
returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.group_members(group_id,user_id,member_role,status)
  values (new.id,new.created_by,'organiser','active')
  on conflict (group_id,user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.add_group_creator_as_owner() from public, anon, authenticated;

-- Seed default global groups and Indian city circles. Safe to re-run.
insert into public.groups (name,slug,description,group_type,visibility,created_by) values
('The LYKYOU Lounge','lykyou-lounge','Your worldwide home base. Meet LYKYOUs, take part in friendly team activities and find people to enjoy LYKN with.','general','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('LYKN Streaming Squad','lykn-streaming-squad','Coordinate listening parties, streaming goals and comeback support together. Share tips and celebrate milestones as a team.','campaign','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('LYKN Fan Project HQ','lykn-fan-project-hq','Plan fan projects from the first idea to the final launch. Create project workspaces, divide tasks and track progress.','project','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('LYKYOU Games Club','lykyou-games-club','A team space for LYKN trivia, group challenges, friendly competitions and future team tournaments.','general','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('LYKYOU Events Crew','lykyou-events-crew','Coordinate online events, watch parties, concert meetups and fan activities across time zones.','campaign','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('LYKYOU Magazine Team','lykyou-magazine-team','Collaborate on LYKYOU Magazine ideas, editorial tasks, interviews and issue planning. Open to interested LYKYOUs.','project','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('LYKN Support Squad','lykn-support-squad','Work together on comeback support, member birthdays, celebration projects and positive fan campaigns.','campaign','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Bengaluru LYKYOUs','bengaluru-lykyous','Connect with LYKYOUs in Bengaluru. Plan local meetups when possible, share event information and find concert buddies.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Mumbai LYKYOUs','mumbai-lykyous','A local space for LYKYOUs in Mumbai and nearby areas to connect, coordinate meetups and attend LYKN-related events together.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Delhi NCR LYKYOUs','delhi-ncr-lykyous','For LYKYOUs across Delhi, Gurugram, Noida and the NCR region. Connect, plan meetups and coordinate event trips.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Hyderabad LYKYOUs','hyderabad-lykyous','Meet LYKYOUs in Hyderabad, share local updates and organise meetups or concert travel together.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Chennai LYKYOUs','chennai-lykyous','A Chennai home for local LYKYOUs to connect, share event plans and organise fan meetups.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Kolkata LYKYOUs','kolkata-lykyous','Connect with LYKYOUs in Kolkata, plan local gatherings and coordinate LYKN event participation.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Pune LYKYOUs','pune-lykyous','Find your local LYKYOU circle in Pune. Connect, plan meetups and share travel plans for fan events.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Ahmedabad LYKYOUs','ahmedabad-lykyous','A local group for Ahmedabad LYKYOUs to meet one another, share plans and coordinate fan activities.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Jaipur LYKYOUs','jaipur-lykyous','Connect with LYKYOUs in Jaipur and nearby Rajasthan cities. Share local plans and organise meetups.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Kochi LYKYOUs','kochi-lykyous','A Kerala-based space for LYKYOUs around Kochi to connect and coordinate local fan activities.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Thiruvananthapuram LYKYOUs','thiruvananthapuram-lykyous','Connect with LYKYOUs in Thiruvananthapuram and across southern Kerala for meetups and fan activities.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Guwahati LYKYOUs','guwahati-lykyous','A Northeast India meeting point for LYKYOUs in Guwahati and nearby cities to connect and plan activities.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Lucknow LYKYOUs','lucknow-lykyous','Connect with LYKYOUs in Lucknow and nearby Uttar Pradesh cities. Share updates and coordinate fan events.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Chandigarh Tricity LYKYOUs','chandigarh-tricity-lykyous','For LYKYOUs around Chandigarh, Mohali and Panchkula to connect and plan local activities.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Indore LYKYOUs','indore-lykyous','A local circle for Indore LYKYOUs to meet, share plans and coordinate fan activities.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a'),
('Bhubaneswar LYKYOUs','bhubaneswar-lykyous','Connect with LYKYOUs in Bhubaneswar and across Odisha, and plan meetups or event travel together.','location','public','230444e5-7be6-4614-b2cd-466d2a92358a')
on conflict (slug) do nothing;