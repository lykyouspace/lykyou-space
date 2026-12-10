import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bug, Lightbulb, MessageSquare, Send, CircleHelp, CheckCircle2 } from "lucide-react";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import "./support-desk.css";

type Feedback = { id:string; category:string; title:string; description:string; severity:string; status:string; admin_response:string; created_at:string };
type Issue = { id:string; title:string; description:string; severity:string; status:string; created_at:string };

const categories = [
  ["bug","Bug report"],["ui_ux","UI / design feedback"],["feature","Feature request"],
  ["suggestion","Improvement suggestion"],["performance","Performance issue"],
  ["security_privacy","Security / privacy concern"],["content","Content correction"],["general","Other feedback"]
];

const statusLabel:Record<string,string> = {
  new:"Received", reviewing:"Reviewing", planned:"Planned", fixed:"Fixed",
  duplicate:"Duplicate", wont_fix:"Closed", investigating:"Investigating",
  fix_in_progress:"Fix in progress"
};

export default function SpaceSupportDeskPage() {
  const { user, configured } = useAuth();
  const [feedback,setFeedback]=useState<Feedback[]>([]);
  const [issues,setIssues]=useState<Issue[]>([]);
  const [loading,setLoading]=useState(true);
  const [category,setCategory]=useState("bug");
  const [severity,setSeverity]=useState("medium");
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [pageUrl,setPageUrl]=useState("");
  const [steps,setSteps]=useState("");
  const [expected,setExpected]=useState("");
  const [actual,setActual]=useState("");
  const [device,setDevice]=useState("Mobile");
  const [browser,setBrowser]=useState("");
  const [attachment,setAttachment]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");

  const load=useCallback(async()=>{
    if(!supabase||!user){setFeedback([]);setIssues([]);setLoading(false);return;}
    setLoading(true);
    const [reports,known]=await Promise.all([
      supabase.from("beta_feedback").select("id,category,title,description,severity,status,admin_response,created_at").eq("tester_id",user.id).order("created_at",{ascending:false}).limit(50),
      supabase.from("beta_known_issues").select("id,title,description,severity,status,created_at").order("created_at",{ascending:false}).limit(50)
    ]);
    if(reports.error)setError(reports.error.message);
    if(known.error)setError(current=>current||known.error.message);
    setFeedback((reports.data??[]) as Feedback[]);
    setIssues((known.data??[]) as Issue[]);
    setLoading(false);
  },[user?.id]);

  useEffect(()=>{void load();},[load]);

  async function submit(e:React.FormEvent){
    e.preventDefault();
    if(!supabase||!user)return;
    setBusy(true);setError("");setMessage("");
    const {error:err}=await supabase.from("beta_feedback").insert({
      tester_id:user.id,category,title:title.trim(),description:description.trim(),severity,
      page_url:pageUrl.trim(),steps_to_reproduce:steps.trim(),expected_result:expected.trim(),
      actual_result:actual.trim(),device,browser:browser.trim(),attachment_url:attachment.trim()
    });
    if(err)setError(err.message);
    else{
      setMessage("Your report has been sent. You can follow its status below.");
      setTitle("");setDescription("");setPageUrl("");setSteps("");setExpected("");setActual("");setBrowser("");setAttachment("");
      await load();
    }
    setBusy(false);
  }

  if(!configured)return <main className="support-desk"><section className="sd-card"><h1>Space Support Desk</h1><p>Feedback is temporarily unavailable while the community connection is configured.</p></section></main>;
  if(!user)return <main className="support-desk"><section className="sd-card sd-hero"><span className="sd-kicker"><CircleHelp size={15}/> HERE TO HELP</span><h1>Space <em>Support Desk</em></h1><p>Found a bug, spotted incorrect information or have an idea? Sign in to send a report and track the response.</p><Link className="sd-button" to="/login">Sign in to continue</Link></section></main>;

  return <main className="support-desk"><div className="sd-shell">
    <header className="sd-hero"><span className="sd-kicker"><CircleHelp size={15}/> LYKYOU SPACE · SUPPORT DESK</span><h1>Help us make the <em>Space better.</em></h1><p>Something broken? Something confusing? Have an idea for what we should add next? Send it here. You can follow your reports and see which known issues we're working on.</p>
      <div className="sd-hero-tags"><span><Bug size={14}/> Bug reports</span><span><Lightbulb size={14}/> Ideas & requests</span><span><MessageSquare size={14}/> Updates</span></div>
    </header>
    {error&&<p className="sd-alert error">{error}</p>}{message&&<p className="sd-alert">{message}</p>}
    <div className="sd-layout">
      <section className="sd-card" id="send-report"><div className="sd-heading"><Bug/><div><h2>Send a report</h2><p>Give us enough detail to reproduce the issue or understand your idea.</p></div></div>
        <form className="sd-form" onSubmit={submit}>
          <label>What is this about?<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></label>
          <label>Title<input required minLength={4} maxLength={140} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. I can't save my profile cover"/></label>
          <label>Tell us more<textarea required minLength={10} maxLength={4000} rows={4} value={description} onChange={e=>setDescription(e.target.value)} placeholder="What happened? What would you like to see changed?"/></label>
          <div className="sd-grid"><label>Priority<select value={severity} onChange={e=>setSeverity(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label><label>Device<select value={device} onChange={e=>setDevice(e.target.value)}><option>Mobile</option><option>Desktop</option><option>Tablet</option><option>Other</option></select></label></div>
          <label>Page or feature<input maxLength={500} value={pageUrl} onChange={e=>setPageUrl(e.target.value)} placeholder="Where did you notice it?"/></label>
          <label>Steps to reproduce (optional)<textarea rows={2} maxLength={2000} value={steps} onChange={e=>setSteps(e.target.value)} placeholder="1. Open… 2. Tap… 3. Notice…"/></label>
          <div className="sd-grid"><label>Expected result<textarea rows={2} maxLength={1000} value={expected} onChange={e=>setExpected(e.target.value)} placeholder="What should happen?"/></label><label>Actual result<textarea rows={2} maxLength={1000} value={actual} onChange={e=>setActual(e.target.value)} placeholder="What happened instead?"/></label></div>
          <div className="sd-grid"><label>Browser (optional)<input maxLength={100} value={browser} onChange={e=>setBrowser(e.target.value)} placeholder="Chrome, Safari…"/></label><label>Screenshot link (optional)<input type="url" maxLength={1000} value={attachment} onChange={e=>setAttachment(e.target.value)} placeholder="Link to an image"/></label></div>
          <p className="sd-hint">Please don't include passwords, private messages or sensitive personal information. Screenshot links are optional; images are not uploaded to Space storage.</p>
          <button className="sd-button" disabled={busy} type="submit"><Send size={16}/>{busy?"Sending…":"Submit report"}</button>
        </form>
      </section>
      <div className="sd-side">
        <section className="sd-card"><div className="sd-heading"><Lightbulb/><div><h2>Known issues & fixes</h2><p>See what the team is already tracking.</p></div></div>
          {loading?<p className="sd-muted">Loading updates…</p>:issues.length?issues.map(x=><article className="sd-item" key={x.id}><div className="sd-item-top"><b>{x.title}</b><span className={"sd-status "+x.status}>{statusLabel[x.status]??x.status.replace(/_/g," ")}</span></div><p>{x.description}</p><small>{x.severity} priority</small></article>):<p className="sd-muted">No known issues have been published. Check back for updates.</p>}
        </section>
        <section className="sd-card"><div className="sd-heading"><MessageSquare/><div><h2>My reports</h2><p>Only you and the admin team can see your submissions.</p></div></div>
          {loading?<p className="sd-muted">Loading your reports…</p>:feedback.length?feedback.map(x=><article className="sd-item" key={x.id}><div className="sd-item-top"><b>{x.title}</b><span className={"sd-status "+x.status}>{statusLabel[x.status]??x.status.replace(/_/g," ")}</span></div><p>{x.description}</p><small>{x.category.replace(/_/g," ")} · {x.severity} · {new Date(x.created_at).toLocaleDateString()}</small>{x.admin_response&&<div className="sd-response"><b>Team response</b><p>{x.admin_response}</p></div>}</article>):<p className="sd-muted">You haven't submitted anything yet.</p>}
        </section>
      </div>
    </div>
    <p className="sd-footnote"><CheckCircle2 size={14}/> Thanks for helping keep LYKYOU Space useful, welcoming and improving.</p>
  </div></main>;
}
