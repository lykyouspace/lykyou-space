import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, ChevronRight, FolderPlus, Users } from "lucide-react";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";

type Group = { id:string; name:string; slug:string; description:string; group_type:string; visibility:string; created_by:string };

export default function GroupsPage(){
 const {user,configured}=useAuth(); const navigate=useNavigate();
 const [groups,setGroups]=useState<Group[]>([]); const [memberships,setMemberships]=useState<Record<string,string>>({}); const [memberCounts,setMemberCounts]=useState<Record<string,number>>({}); const [latestActivity,setLatestActivity]=useState<Record<string,string>>({});
 const [name,setName]=useState(""); const [description,setDescription]=useState(""); const [groupType,setGroupType]=useState("general");
 const [busy,setBusy]=useState(""); const [loading,setLoading]=useState(true); const [message,setMessage]=useState(""); const [error,setError]=useState(""); const [filter,setFilter]=useState("all");
 const load=useCallback(async()=>{
  if(!configured||!supabase){setLoading(false);return;}
  const {data,error:e}=await supabase.from("groups").select("id,name,slug,description,group_type,visibility,created_by").order("created_at",{ascending:false});
  if(e)setError(e.message); const rows=(data??[]) as Group[]; setGroups(rows);
  if(rows.length){
   const [{data:memberRows},{data:announcementRows}] = await Promise.all([
    supabase.from("group_members").select("group_id,user_id").eq("status","active").in("group_id",rows.map(g=>g.id)),
    supabase.from("group_announcements").select("group_id,title,created_at").in("group_id",rows.map(g=>g.id)).order("created_at",{ascending:false})
   ]);
   const counts:Record<string,number>={};(memberRows??[]).forEach((row:any)=>counts[row.group_id]=(counts[row.group_id]??0)+1);setMemberCounts(counts);
   const latest:Record<string,string>={};(announcementRows??[]).forEach((row:any)=>{if(!latest[row.group_id])latest[row.group_id]=row.title;});setLatestActivity(latest);
  }else{setMemberCounts({});setLatestActivity({});}
  if(user&&rows.length){const {data:m}=await supabase.from("group_members").select("group_id,status").eq("user_id",user.id).in("group_id",rows.map(g=>g.id));const map:Record<string,string>={};(m??[]).forEach((x:any)=>map[x.group_id]=x.status);setMemberships(map);}else setMemberships({});
  setLoading(false);
 },[configured,user?.id]);
 useEffect(()=>{void load();},[load]);
 async function requestJoin(group:Group){
  if(!user){navigate("/login");return;} if(!supabase)return;setBusy(group.id);setError("");setMessage("");
  const {error:e}=await supabase.from("group_members").insert({group_id:group.id,user_id:user.id,status:"pending",member_role:"member"});
  if(e)setError(e.code==="23505"?"You already have a request or membership for this group.":e.message);
  else{setMessage("Your request has been sent to the group owner.");await load();}setBusy("");
 }
 async function createGroup(e:FormEvent){
  e.preventDefault();if(!supabase||!user){navigate("/login");return;}setBusy("create");setError("");setMessage("");
  const slug=name.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48)+"-"+Math.random().toString(36).slice(2,6);
  const {data,error:e2}=await supabase.from("groups").insert({name:name.trim(),slug,description:description.trim(),group_type:groupType,visibility:"public",created_by:user.id}).select("id,slug").single();
  if(e2)setError(e2.message);else if(data){setName("");setDescription("");navigate("/groups/"+data.slug);}
  setBusy("");
 }
 const shown=groups.filter(g=>filter==="all"||(filter==="local"?g.group_type==="location":filter==="projects"?g.group_type==="project":filter==="campaigns"?g.group_type==="campaign":true));
 const mine=groups.filter(g=>memberships[g.id]==="active");
 const streaming=groups.find(g=>g.slug==="lykn-streaming-squad");
 return <div className="groups-page groups-page-v2 groups-collab-page">
  <header className="groups-heading space-design-banner groups-design-banner"><div className="groups-banner-copy"><div className="eyebrow">FIND YOUR TEAM · MAKE THINGS HAPPEN</div><h2>Better together.</h2><p>Find your people, take on shared goals and build something together in the LYKN universe.</p><div className="groups-banner-caption">Play together · Build together · Achieve together ♡</div></div><div className="groups-banner-art" aria-hidden="true"><span>✦</span><span>✧</span><img src="/lykyou-wolf-mascot.svg" alt=""/></div></header>
  {error&&<div className="auth-message error">{error}</div>}{message&&<div className="auth-message success">{message}</div>}
  <div className="groups-overview"><div><strong>{groups.length}</strong><span>Groups</span></div><div><strong>{mine.length}</strong><span>Your groups</span></div><div><strong>{groups.filter(g=>g.group_type==="project"||g.group_type==="campaign").length}</strong><span>Project & campaign teams</span></div><p>Worldwide LYKYOU collaboration · text-first, no extra uploads</p></div>
  {streaming&&<button className="group-streaming-feature" onClick={()=>navigate("/groups/"+streaming.slug)}><span className="eyebrow">SPECIAL GROUP · STREAMING ONLY</span><strong>LYKN Streaming Squad</strong><span>Platform guides, streaming campaigns and scheduled streaming parties — no generic quizzes.</span><b>Open Streaming Hub <ArrowRight size={15}/></b></button>}
  <form className="group-create" onSubmit={createGroup}><div><div className="eyebrow">START YOUR OWN CORNER</div><h3>Create a group</h3><p>Any signed-in LYKYOU can create a public group and become its owner.</p></div><input value={name} onChange={e=>setName(e.target.value)} placeholder="Give your group a name" maxLength={60} required/><select value={groupType} onChange={e=>setGroupType(e.target.value)}><option value="general">Team / interest group</option><option value="project">Project team</option><option value="campaign">Campaign squad</option><option value="location">Local LYKYOUs</option></select><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="What's this group for?" maxLength={1000} rows={2}/><button className="button-primary" type="submit" disabled={busy==="create"||!user}>{busy==="create"?"Creating…":<><FolderPlus size={15}/> Create group</>}</button></form>
  <div className="groups-content-grid"><div className="groups-main-content"><div className="groups-section-heading"><div><span className="eyebrow">FIND YOUR TEAM</span><h3>Explore groups</h3><p>Open any group to see its own dedicated space. Join to unlock member activities.</p></div></div>
   <div className="groups-category-tabs" role="tablist" aria-label="Filter groups">{[["all","All groups"],["projects","Project teams"],["campaigns","Campaign squads"],["local","Local groups"]].map(([v,l])=><button key={v} type="button" className={filter===v?"active":""} onClick={()=>setFilter(v)}>{l}</button>)}</div>
   {loading?<div className="member-empty">Loading groups…</div>:!configured?<div className="member-empty">Groups will appear when the database is connected.</div>:shown.length===0?<div className="groups-empty-state"><span>✦</span><h3>No groups here yet</h3><p>Create the first one and invite other LYKYOUs.</p></div>:<div className="groups-grid">{shown.map(g=>{const status=memberships[g.id];return <article className="group-card" key={g.id}><button className="group-card-open" onClick={()=>navigate("/groups/"+g.slug)}><div className="group-card-top"><span>{g.group_type.replace("_"," ")}</span><Users size={18}/></div><h3>{g.name}</h3><p>{g.description||"A team space for LYKYOUs to make things happen."}</p><div className="group-card-activity"><span><Users size={13}/>{memberCounts[g.id]??0} members</span><span>{latestActivity[g.id]?"Latest: "+latestActivity[g.id]:"Ready for its first update"}</span></div><span className="group-open-link">Open group <ChevronRight size={14}/></span></button><div className="group-card-bottom">{status==="active"?<span className="group-status"><Check size={13}/> Joined</span>:status==="pending"?<span className="group-status pending">Request pending</span>:<button className="button-outline button-small" onClick={()=>void requestJoin(g)} disabled={busy===g.id}>{busy===g.id?"Sending…":"Request to join"}</button>}</div></article>})}</div>}
  </div><aside className="groups-side-content"><section className="groups-side-card"><span className="eyebrow">YOUR LITTLE CORNER</span><h3>My groups</h3>{mine.length?mine.slice(0,8).map(g=><button className="groups-side-row" key={g.id} onClick={()=>navigate("/groups/"+g.slug)}><span className="groups-side-icon">✦</span><div><strong>{g.name}</strong><small>{g.group_type.replace("_"," ")}</small></div><ChevronRight size={14}/></button>):<p>You haven't joined a group yet. Create one or request to join a team.</p>}</section><section className="groups-side-card"><span className="eyebrow">HOW GROUPS WORK</span><h3>Three ways to team up</h3><p><strong>Play together</strong> — daily quests, quizzes and weekly challenges.</p><p><strong>Build together</strong> — group projects and tasks.</p><p><strong>Achieve together</strong> — shared progress, milestones and leaderboards.</p><p><strong>Streaming Squad</strong> — separate hub for platform guides and streaming parties.</p></section></aside></div>
 </div>;
}
