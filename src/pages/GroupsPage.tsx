import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Check, ChevronRight, FolderPlus, Users, Target, ListChecks, Plus, CalendarDays } from "lucide-react";
import { useAuth, useStaffRole } from "../lib/auth";
import { supabase } from "../lib/supabase";

type Group = { id: string; name: string; slug: string; description: string; group_type: string; visibility: string; created_by: string };
type Mission = { id: string; title: string; description: string; goal_count: number; status: string; created_by: string };
type Project = { id: string; title: string; description: string; status: string; created_by: string };
type Task = { id: string; title: string; details: string; status: string; due_at: string | null };

export default function GroupsPage() {
  const { user, configured } = useAuth();
  const { isModerator } = useStaffRole();
  const [groups, setGroups] = useState<Group[]>([]);
  const [memberships, setMemberships] = useState<Record<string,string>>({});
  const [pending, setPending] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [groupType, setGroupType] = useState("general");
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [error, setError] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [completedMissionIds, setCompletedMissionIds] = useState<string[]>([]);
  const [missionCounts, setMissionCounts] = useState<Record<string,number>>({});
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Record<string,Task[]>>({});
  const [missionTitle, setMissionTitle] = useState("");
  const [missionDescription, setMissionDescription] = useState("");
  const [missionGoal, setMissionGoal] = useState("1");
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [taskDrafts, setTaskDrafts] = useState<Record<string,string>>({});

  const load = useCallback(async () => {
    if (!configured || !supabase) { setGroups([]); setLoading(false); return; }
    const { data, error: loadError } = await supabase.from("groups")
      .select("id,name,slug,description,group_type,visibility,created_by").order("created_at", { ascending: false });
    if (loadError) setError(loadError.message);
    const rows = (data ?? []) as Group[];
    setGroups(rows);
    if (user && rows.length) {
      const { data: mine } = await supabase.from("group_members")
        .select("group_id,status").eq("user_id", user.id).in("group_id", rows.map((g) => g.id));
      const map: Record<string,string> = {};
      (mine ?? []).forEach((row: any) => { map[row.group_id] = row.status; });
      setMemberships(map);
    } else setMemberships({});
    if (isModerator || rows.some((group) => group.created_by === user?.id)) {
      const { data: requests } = await supabase.from("group_members")
        .select("group_id,user_id,joined_at").eq("status", "pending").order("joined_at", { ascending: true }).limit(50);
      const ids = [...new Set((requests ?? []).map((row: any) => row.user_id))];
      const groupIds = [...new Set((requests ?? []).map((row: any) => row.group_id))];
      const [{ data: profiles }, { data: groupRows }] = await Promise.all([
        ids.length ? supabase.from("profiles").select("id,username,display_name").in("id", ids) : Promise.resolve({ data: [] as any[] }),
        groupIds.length ? supabase.from("groups").select("id,name").in("id", groupIds) : Promise.resolve({ data: [] as any[] }),
      ]);
      const profileMap = new Map((profiles ?? []).map((p: any) => [p.id,p]));
      const groupMap = new Map((groupRows ?? []).map((g: any) => [g.id,g]));
      setPending((requests ?? []).map((r: any) => ({ ...r, person: profileMap.get(r.user_id), group: groupMap.get(r.group_id) })));
    } else setPending([]);
    setLoading(false);
  }, [configured, user?.id, isModerator]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (selectedGroup) document.getElementById("group-workspace")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedGroup?.id]);

  const loadWorkspace = useCallback(async (group: Group) => {
    if (!supabase) return;
    setSelectedGroup(group);
    setError("");
    const [{ data: missionRows, error: missionError }, { data: projectRows, error: projectError }] = await Promise.all([
      supabase.from("group_missions").select("id,title,description,goal_count,status,created_by").eq("group_id",group.id).order("created_at",{ascending:false}),
      supabase.from("group_projects").select("id,title,description,status,created_by").eq("group_id",group.id).order("created_at",{ascending:false}),
    ]);
    if (missionError || projectError) setError(missionError?.message ?? projectError?.message ?? "Could not load group activities.");
    setMissions((missionRows ?? []) as Mission[]);
    setProjects((projectRows ?? []) as Project[]);
    const missionIds=(missionRows??[]).map((m:any)=>m.id);
    if(user && missionIds.length){
      const [{data:mine},{data:allCompletions}]=await Promise.all([
        supabase.from("group_mission_completions").select("mission_id").eq("user_id",user.id).in("mission_id",missionIds),
        supabase.from("group_mission_completions").select("mission_id").in("mission_id",missionIds),
      ]);
      setCompletedMissionIds((mine??[]).map((x:any)=>x.mission_id));
      const counts:Record<string,number>={};(allCompletions??[]).forEach((x:any)=>{counts[x.mission_id]=(counts[x.mission_id]??0)+1;});setMissionCounts(counts);
    } else {setCompletedMissionIds([]);setMissionCounts({});}
    const projectIds=(projectRows??[]).map((p:any)=>p.id);
    if(projectIds.length){
      const {data:taskRows}=await supabase.from("group_project_tasks").select("id,project_id,title,details,status,due_at").in("project_id",projectIds).order("created_at",{ascending:true});
      const byProject:Record<string,Task[]>={};
      (taskRows??[]).forEach((t:any)=>{(byProject[t.project_id]??=[]).push(t);});
      setTasks(byProject);
    } else setTasks({});
  },[user?.id]);

  async function join(group: Group) {
    if (!user) { setMessage("Sign in to request group membership."); return; }
    if (!supabase) return;
    setBusy(group.id); setError(""); setMessage("");
    const { error: joinError } = await supabase.from("group_members").insert({
      group_id: group.id, user_id: user.id, status: "pending", member_role: "member",
    });
    if (joinError) setError(joinError.code === "23505" ? "You already have a request or membership for this group." : joinError.message);
    else { setMessage(`Your request to join ${group.name} has been sent for review.`); await load(); }
    setBusy("");
  }

  async function createGroup(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !user) { setMessage("Sign in to create a group."); return; }
    setBusy("create"); setError(""); setMessage("");
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,50) + "-" + Math.random().toString(36).slice(2,6);
    const { data, error: createError } = await supabase.from("groups").insert({
      name: name.trim(), slug, description: description.trim(), group_type: groupType,
      visibility: "public", created_by: user.id,
    }).select("id,name,slug,description,group_type,visibility,created_by").single();
    if (createError) setError(createError.message);
    else {
      setName(""); setDescription(""); setMessage("Your group is live. You're its owner and first member.");
      await load();
      if(data){setMemberships(current=>({...current,[data.id]:"active"}));await loadWorkspace(data as Group);}
    }
    setBusy("");
  }

  async function approve(groupId: string, userId: string) {
    if (!supabase) return;
    const key = groupId + userId; setBusy(key);
    const { error: approveError } = await supabase.from("group_members")
      .update({ status: "active" }).eq("group_id", groupId).eq("user_id", userId);
    if (approveError) setError(approveError.message);
    else { setMessage("Membership approved."); await load(); }
    setBusy("");
  }

  async function createMission(event: FormEvent) {
    event.preventDefault(); if(!supabase||!user||!selectedGroup)return;
    setBusy("mission");setError("");
    const {error:e}=await supabase.from("group_missions").insert({group_id:selectedGroup.id,title:missionTitle.trim(),description:missionDescription.trim(),goal_count:Number(missionGoal),created_by:user.id});
    if(e)setError(e.message);else{setMissionTitle("");setMissionDescription("");setMissionGoal("1");setMessage("Group mission created.");await loadWorkspace(selectedGroup);}
    setBusy("");
  }
  async function completeMission(mission:Mission){
    if(!supabase||!user)return;
    setBusy(mission.id);
    const {error:e}=await supabase.from("group_mission_completions").insert({mission_id:mission.id,user_id:user.id});
    if(e)setError(e.code==="23505"?"You've already completed this mission.":e.message);
    else{setCompletedMissionIds(v=>[...v,mission.id]);setMissionCounts(v=>({...v,[mission.id]:(v[mission.id]??0)+1}));setMessage("Your contribution has been counted.");}
    setBusy("");
  }
  async function createProject(event:FormEvent){
    event.preventDefault();if(!supabase||!user||!selectedGroup)return;
    setBusy("project");setError("");
    const {error:e}=await supabase.from("group_projects").insert({group_id:selectedGroup.id,title:projectTitle.trim(),description:projectDescription.trim(),created_by:user.id});
    if(e)setError(e.message);else{setProjectTitle("");setProjectDescription("");setMessage("Project workspace created.");await loadWorkspace(selectedGroup);}
    setBusy("");
  }
  async function addTask(project:Project){
    if(!supabase||!user)return;const title=(taskDrafts[project.id]??"").trim();if(!title)return;
    setBusy(project.id);const {error:e}=await supabase.from("group_project_tasks").insert({project_id:project.id,title,created_by:user.id});
    if(e)setError(e.message);else{setTaskDrafts(v=>({...v,[project.id]:""}));await loadWorkspace(selectedGroup!);}
    setBusy("");
  }
  async function updateTask(task:Task,project:Project){
    if(!supabase)return;const next=task.status==="todo"?"in_progress":task.status==="in_progress"?"done":"todo";
    setBusy(task.id);const {error:e}=await supabase.from("group_project_tasks").update({status:next}).eq("id",task.id);
    if(e)setError(e.message);else await loadWorkspace(selectedGroup!);setBusy("");
  }

  const activeGroups = groups.filter((group) => memberships[group.id] === "active");
  const visibleGroups = activeCategory === "all" ? groups : groups.filter((group) => {
    const type = group.group_type.toLowerCase();
    return activeCategory === "projects" ? type.includes("project") : activeCategory === "campaigns" ? type.includes("campaign") : activeCategory === "local" ? type.includes("location") : true;
  });
  const canManage = !!user && !!selectedGroup && (selectedGroup.created_by===user.id || isModerator);

  return <div className="groups-page groups-page-v2 groups-collab-page">
    <header className="groups-heading space-design-banner groups-design-banner">
      <div className="groups-banner-copy">
        <div className="eyebrow">FIND YOUR TEAM · MAKE THINGS HAPPEN</div>
        <h2>Better together.</h2>
        <p>Build a team, take on shared missions and turn fandom ideas into real projects.</p>
        <div className="groups-banner-caption">Play together · Build together · Achieve together ♡</div>
      </div>
      <div className="groups-banner-art" aria-hidden="true"><span>✦</span><span>✧</span><img src="/lykyou-wolf-mascot.svg" alt=""/></div>
    </header>
    {error && <div className="auth-message error">{error}</div>}{message && <div className="auth-message success">{message}</div>}
    <div className="groups-overview"><div><strong>{groups.length}</strong><span>Groups</span></div><div><strong>{activeGroups.length}</strong><span>Your teams</span></div><div><strong>{groups.filter(g=>g.group_type==="project"||g.group_type==="campaign").length}</strong><span>Build teams</span></div><p>Worldwide LYKYOU collaboration · no uploads needed</p></div>
    <form className="group-create" onSubmit={createGroup}>
      <div><div className="eyebrow">START YOUR OWN CORNER</div><h3>Create a group</h3><p>Anyone with a LYKYOU Space account can start a group and become its owner.</p></div>
      <input value={name} onChange={e=>setName(e.target.value)} placeholder="Give your group a name" maxLength={60} required/>
      <select value={groupType} onChange={e=>setGroupType(e.target.value)}><option value="general">Team / interest group</option><option value="project">Project team</option><option value="campaign">Campaign squad</option><option value="location">Local LYKYOUs</option></select>
      <textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="What's this group for? What will members do together?" maxLength={1000} rows={2}/>
      <button className="button-primary" type="submit" disabled={busy==="create"||!user}>{busy==="create"?"Creating…":user?<><FolderPlus size={15}/> Create group</>:"Sign in to create a group"}</button>
    </form>
    <div className="groups-content-grid">
      <div className="groups-main-content">
        <div className="groups-section-heading"><div><span className="eyebrow">FIND YOUR TEAM</span><h3>Explore groups</h3><p>Join a group to unlock its missions and project workspace.</p></div></div>
        <div className="groups-category-tabs" role="tablist" aria-label="Filter groups">{[["all","All groups"],["projects","Project teams"],["campaigns","Campaign squads"],["local","Local groups"]].map(([v,l])=><button key={v} type="button" className={activeCategory===v?"active":""} onClick={()=>setActiveCategory(v)}>{l}</button>)}</div>
        {loading?<div className="member-empty">Loading groups…</div>:!configured?<div className="member-empty">Groups will appear when the database is connected.</div>:visibleGroups.length===0?<div className="groups-empty-state"><span>✦</span><h3>No groups here yet</h3><p>Create the first one and invite other LYKYOUs to join.</p></div>:<div className="groups-grid">{visibleGroups.map(group=>{const status=memberships[group.id];return <article className="group-card group-card-clickable" key={group.id} role="button" tabIndex={0} aria-label={`${status==="active"?"Open":"View"} ${group.name}`} onClick={()=>{if(status==="active")void loadWorkspace(group);else if(status==="pending")setMessage(`Your request to join ${group.name} is awaiting approval.`);else void join(group);}} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();if(status==="active")void loadWorkspace(group);else if(status==="pending")setMessage(`Your request to join ${group.name} is awaiting approval.`);else void join(group);}}}><div className="group-card-top"><span>{group.group_type.replace("_"," ")}</span><Users size={18}/></div><h3>{group.name}</h3><p>{group.description||"A team space for LYKYOUs to make things happen."}</p><div className="group-card-bottom">{status==="active"?<><span className="group-status"><Check size={13}/> Joined</span><button className="button-outline button-small" onClick={event=>{event.stopPropagation();void loadWorkspace(group);}}>Open workspace <ChevronRight size={14}/></button></>:status==="pending"?<span className="group-status pending">Request pending</span>:<button className="button-outline button-small" onClick={event=>{event.stopPropagation();void join(group);}} disabled={busy===group.id}>{busy===group.id?"Sending…":"Request to join"}</button>}</div></article>})}</div>}
        {selectedGroup&&<section className="group-workspace" id="group-workspace">
          <div className="group-workspace-head"><div><span className="eyebrow">TEAM WORKSPACE</span><h3>{selectedGroup.name}</h3><p>{selectedGroup.description}</p></div><button className="button-outline button-small" onClick={()=>setSelectedGroup(null)}>Close workspace</button></div>
          <div className="group-workspace-columns">
            <section className="group-tool-panel"><div className="group-tool-title"><Target size={18}/><div><h4>Shared missions</h4><p>Every member's contribution moves the team forward.</p></div></div>
              {canManage&&<form className="group-tool-form" onSubmit={createMission}><input value={missionTitle} onChange={e=>setMissionTitle(e.target.value)} placeholder="Mission title" maxLength={100} required/><textarea value={missionDescription} onChange={e=>setMissionDescription(e.target.value)} placeholder="What should the team do?" rows={2}/><label>Team target <input type="number" min="1" max="10000" value={missionGoal} onChange={e=>setMissionGoal(e.target.value)}/></label><button className="button-primary button-small" disabled={busy==="mission"}><Plus size={14}/> Add mission</button></form>}
              {missions.length===0?<p className="member-empty small">No missions yet. The group owner can add the first challenge.</p>:missions.map(m=><article className="group-mission-card" key={m.id}><strong>{m.title}</strong><p>{m.description}</p><small>Team progress: {missionCounts[m.id]??0} / {m.goal_count} contributions</small><div className="group-mission-progress"><span style={{width:Math.min(100,((missionCounts[m.id]??0)/m.goal_count)*100)+"%"}}/></div>{completedMissionIds.includes(m.id)?<span className="group-status"><Check size={13}/> You contributed</span>:<button className="button-outline button-small" onClick={()=>void completeMission(m)} disabled={busy===m.id}>Mark my contribution</button>}</article>)}
            </section>
            <section className="group-tool-panel"><div className="group-tool-title"><ListChecks size={18}/><div><h4>Project workspaces</h4><p>Split an idea into small tasks and track progress.</p></div></div>
              {canManage&&<form className="group-tool-form" onSubmit={createProject}><input value={projectTitle} onChange={e=>setProjectTitle(e.target.value)} placeholder="Project name" maxLength={100} required/><textarea value={projectDescription} onChange={e=>setProjectDescription(e.target.value)} placeholder="What's the team building?" rows={2}/><button className="button-primary button-small" disabled={busy==="project"}><Plus size={14}/> Start project</button></form>}
              {projects.length===0?<p className="member-empty small">No projects yet. Start one when your group is ready to build something.</p>:projects.map(p=><article className="group-project-card" key={p.id}><strong>{p.title}</strong><p>{p.description}</p><div className="group-task-list">{(tasks[p.id]??[]).map(t=><button key={t.id} className={`group-task-row task-${t.status}`} onClick={()=>void updateTask(t,p)} disabled={busy===t.id}><span>{t.status==="done"?"✓":t.status==="in_progress"?"◷":"○"}</span>{t.title}<small>{t.status.replace("_"," ")}</small></button>)}</div>{canManage&&<div className="group-add-task"><input value={taskDrafts[p.id]??""} onChange={e=>setTaskDrafts(v=>({...v,[p.id]:e.target.value}))} placeholder="Add a task" maxLength={120}/><button onClick={()=>void addTask(p)} disabled={busy===p.id}><Plus size={15}/></button></div>}</article>)}
            </section>
          </div>
        </section>}
        {(isModerator || groups.some(group=>group.created_by===user?.id))&&<section className="group-requests"><div className="member-panel-heading"><h3>Pending group requests</h3><span>{pending.length}</span></div>{pending.length===0?<p className="member-empty small">No pending group requests.</p>:pending.map(row=><div className="group-request-row" key={row.group_id+row.user_id}><div><strong>{row.person?.display_name??"LYKYOU"}</strong><span>@{row.person?.username??"member"} · {row.group?.name??"Group"}</span></div><button onClick={()=>void approve(row.group_id,row.user_id)} disabled={busy===row.group_id+row.user_id}>Approve</button></div>)}</section>}
      </div>
      <aside className="groups-side-content"><section className="groups-side-card"><span className="eyebrow">YOUR LITTLE CORNER</span><h3>My groups</h3>{activeGroups.length?activeGroups.slice(0,6).map(group=><button className="groups-side-row" key={group.id} onClick={()=>void loadWorkspace(group)}><span className="groups-side-icon">✦</span><div><strong>{group.name}</strong><small>{group.group_type.replace("_"," ")}</small></div><ChevronRight size={14}/></button>):<p>You haven't joined a group yet. Create one or request to join a team.</p>}</section><section className="groups-side-card"><span className="eyebrow">HOW GROUPS WORK</span><h3>Three ways to team up</h3><p><Target size={15}/> <strong>Play together</strong> — shared missions and challenges.</p><p><ListChecks size={15}/> <strong>Build together</strong> — projects, tasks and deadlines.</p><p><CalendarDays size={15}/> <strong>Achieve together</strong> — track team progress as you contribute.</p></section></aside>
    </div>
  </div>;
}
