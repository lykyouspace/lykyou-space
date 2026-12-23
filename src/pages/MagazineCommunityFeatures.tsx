import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { BookOpen, CalendarDays, Check, Clock3, Crown, MessageSquareText, Plus, Sparkles, Vote, Users, X } from "lucide-react";
import { useAuth, useStaffRole } from "../lib/auth";
import { supabase } from "../lib/supabase";

type Prompt = { id: string; month_start: string; title: string; description: string; prompt_text: string; status: string };
type Poll = { id: string; title: string; description: string; options: string[]; closes_at: string | null; status: string };
type Party = { id: string; issue_id: string | null; title: string; description: string; starts_at: string; timezone: string; meeting_url: string | null; status: string };
type Issue = { id: string; issue_number: string; title: string };
type Member = { id: string; username: string; display_name: string };

const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10); };
const localDateTime = () => { const d = new Date(Date.now() + 7 * 86400000); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
const fmtDate = (value: string, timezone = "Asia/Kolkata") => new Intl.DateTimeFormat("en-IN", { dateStyle: "full", timeStyle: "short", timeZone: timezone }).format(new Date(value));

export default function MagazineCommunityFeatures() {
  const { user } = useAuth();
  const { isAdmin } = useStaffRole();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [votes, setVotes] = useState<any[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [rsvps, setRsvps] = useState<any[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [promptForm, setPromptForm] = useState({ month_start: monthStart(), title: "", description: "", prompt_text: "" });
  const [pollForm, setPollForm] = useState({ title: "", description: "", options: "", closes_at: "" });
  const [partyForm, setPartyForm] = useState({ issue_id: "", title: "", description: "", starts_at: localDateTime(), timezone: "Asia/Kolkata", meeting_url: "" });
  const [entryDrafts, setEntryDrafts] = useState<Record<string, { title: string; response: string; external_url: string }>>({});
  const [badgeForm, setBadgeForm] = useState({ user_id: "", badge_id: "magazine_contributor", award_note: "" });
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    if (!supabase || !user) { setLoading(false); return; }
    setLoading(true);
    const [p, e, q, v, rp, rr, is, ms] = await Promise.all([
      supabase.from("magazine_theme_prompts").select("id,month_start,title,description,prompt_text,status").order("month_start", { ascending: false }),
      supabase.from("magazine_prompt_entries").select("id,prompt_id,user_id,title,response,external_url,created_at").order("created_at", { ascending: false }),
      supabase.from("magazine_reader_polls").select("id,title,description,options,closes_at,status").order("created_at", { ascending: false }),
      supabase.from("magazine_reader_votes").select("poll_id,user_id,option_index"),
      supabase.from("magazine_reading_parties").select("id,issue_id,title,description,starts_at,timezone,meeting_url,status").order("starts_at", { ascending: true }),
      supabase.from("magazine_reading_party_rsvps").select("party_id,user_id,response"),
      supabase.from("magazine_issues").select("id,issue_number,title").in("status", ["published","archived"]).order("published_at", { ascending: false }),
      isAdmin ? supabase.from("profiles").select("id,username,display_name").order("display_name") : Promise.resolve({ data: [], error: null } as any),
    ]);
    const errors = [p.error,e.error,q.error,v.error,rp.error,rr.error,is.error,ms.error].filter(Boolean);
    if (errors.length) setNotice("Some magazine community sections could not load. " + (errors[0] as any).message);
    setPrompts((p.data ?? []) as Prompt[]); setEntries(e.data ?? []); setPolls((q.data ?? []) as Poll[]);
    setVotes(v.data ?? []); setParties((rp.data ?? []) as Party[]); setRsvps(rr.data ?? []);
    setIssues((is.data ?? []) as Issue[]); setMembers((ms.data ?? []) as Member[]);
    setLoading(false);
  }, [user, isAdmin]);

  useEffect(() => { void load(); }, [load]);

  const activePrompts = prompts.filter(p => p.status === "published");
  const activePolls = polls.filter(p => p.status === "open" || (isAdmin && p.status === "draft"));
  const upcomingParties = parties.filter(p => p.status === "planned");

  async function createPrompt(event: FormEvent) {
    event.preventDefault(); if (!supabase || !user || !isAdmin) return;
    setBusy("prompt");
    const { error } = await supabase.from("magazine_theme_prompts").upsert({ ...promptForm, status: "published", created_by: user.id }, { onConflict: "month_start" });
    setNotice(error ? error.message : "Monthly theme prompt published.");
    setBusy(""); if (!error) { setPromptForm({ month_start: monthStart(), title: "", description: "", prompt_text: "" }); await load(); }
  }
  async function submitEntry(event: React.FormEvent, promptId: string) {
    event.preventDefault(); if (!supabase || !user) return;
    const draft = entryDrafts[promptId]; if (!draft?.title.trim() || !draft.response.trim()) return;
    setBusy("entry-" + promptId);
    const { error } = await supabase.from("magazine_prompt_entries").upsert({ prompt_id: promptId, user_id: user.id, title: draft.title.trim(), response: draft.response.trim(), external_url: draft.external_url.trim() || null }, { onConflict: "prompt_id,user_id" });
    setNotice(error ? error.message : "Your monthly prompt contribution has been saved.");
    setBusy(""); if (!error) await load();
  }
  async function createPoll(event: React.FormEvent) {
    event.preventDefault(); if (!supabase || !user || !isAdmin) return;
    const options = pollForm.options.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 6);
    if (options.length < 2) { setNotice("Add at least two poll options."); return; }
    setBusy("poll");
    const { error } = await supabase.from("magazine_reader_polls").insert({ title: pollForm.title.trim(), description: pollForm.description.trim(), options, closes_at: pollForm.closes_at ? new Date(pollForm.closes_at).toISOString() : null, status: "open", created_by: user.id });
    setNotice(error ? error.message : "Reader vote is now open.");
    setBusy(""); if (!error) { setPollForm({ title: "", description: "", options: "", closes_at: "" }); await load(); }
  }
  async function castVote(pollId: string, optionIndex: number) {
    if (!supabase || !user) return;
    setBusy("vote-" + pollId);
    const { error } = await supabase.from("magazine_reader_votes").upsert({ poll_id: pollId, user_id: user.id, option_index: optionIndex }, { onConflict: "poll_id,user_id" });
    setNotice(error ? error.message : "Your vote has been recorded. You can change it while voting is open.");
    setBusy(""); if (!error) await load();
  }
  async function createParty(event: React.FormEvent) {
    event.preventDefault(); if (!supabase || !user || !isAdmin) return;
    setBusy("party");
    const { error } = await supabase.from("magazine_reading_parties").insert({ issue_id: partyForm.issue_id || null, title: partyForm.title.trim(), description: partyForm.description.trim(), starts_at: new Date(partyForm.starts_at).toISOString(), timezone: partyForm.timezone, meeting_url: partyForm.meeting_url.trim() || null, created_by: user.id, status: "planned" });
    setNotice(error ? error.message : "Reading party scheduled.");
    setBusy(""); if (!error) { setPartyForm({ issue_id: "", title: "", description: "", starts_at: localDateTime(), timezone: "Asia/Kolkata", meeting_url: "" }); await load(); }
  }
  async function rsvp(partyId: string, response: "going" | "interested") {
    if (!supabase || !user) return;
    setBusy("rsvp-" + partyId);
    const { error } = await supabase.from("magazine_reading_party_rsvps").upsert({ party_id: partyId, user_id: user.id, response }, { onConflict: "party_id,user_id" });
    setNotice(error ? error.message : response === "going" ? "You're on the reading party list." : "You're marked as interested.");
    setBusy(""); if (!error) await load();
  }
  async function awardBadge(event: React.FormEvent) {
    event.preventDefault(); if (!supabase || !user || !isAdmin || !badgeForm.user_id) return;
    setBusy("badge");
    const { data: existing } = await supabase.from("user_badges").select("id").eq("user_id", badgeForm.user_id).eq("badge_id", badgeForm.badge_id).limit(1);
    const result = existing?.length ? { error: null } : await supabase.from("user_badges").insert({ user_id: badgeForm.user_id, badge_id: badgeForm.badge_id, awarded_by: user.id, award_note: badgeForm.award_note.trim() });
    setNotice(result.error ? result.error.message : existing?.length ? "That member already has this magazine badge." : "Contributor badge awarded.");
    setBusy(""); if (!result.error && !existing?.length) setBadgeForm({ ...badgeForm, award_note: "" });
  }

  if (!user) return <section className="magazine-community"><div className="magazine-community-heading"><Sparkles/><div><h2>More from the Magazine</h2><p>Sign in to join monthly prompts, reader votes and reading parties.</p></div></div></section>;
  return <section className="magazine-community">
    <div className="magazine-community-heading"><div><span className="magazine-eyebrow">BE PART OF THE EDITION</span><h2>The Magazine Community</h2><p>Don't just read along — help shape each issue and celebrate the people who make it.</p></div><BookOpen size={30}/></div>
    {notice && <div className="magazine-community-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={14}/></button></div>}
    {loading ? <p className="magazine-community-loading">Opening the reader community…</p> : <>
      <div className="magazine-community-grid">
        <section className="magazine-community-card magazine-prompts-card">
          <div className="magazine-community-card-title"><div><span className="magazine-eyebrow">MONTHLY CREATIVE CORNER</span><h3>Monthly theme prompts</h3><p>A fresh idea each month for stories, fan art, essays, playlists or other creative contributions.</p></div><Sparkles/></div>
          {activePrompts.length ? activePrompts.map(prompt => {
            const own = entries.find(e => e.prompt_id === prompt.id && e.user_id === user.id);
            const draft = entryDrafts[prompt.id] || { title: own?.title || "", response: own?.response || "", external_url: own?.external_url || "" };
            const promptEntries = entries.filter(e => e.prompt_id === prompt.id);
            return <article className="magazine-prompt-item" key={prompt.id}>
              <small>{new Date(prompt.month_start + "T12:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</small><h4>{prompt.title}</h4>{prompt.description && <p>{prompt.description}</p>}<blockquote>{prompt.prompt_text}</blockquote>
              <form onSubmit={e => void submitEntry(e, prompt.id)} className="magazine-inline-form">
                <input required maxLength={120} value={draft.title} onChange={e => setEntryDrafts({ ...entryDrafts, [prompt.id]: { ...draft, title: e.target.value } })} placeholder="Your contribution title"/>
                <textarea required rows={3} maxLength={2500} value={draft.response} onChange={e => setEntryDrafts({ ...entryDrafts, [prompt.id]: { ...draft, response: e.target.value } })} placeholder="Share your response or creative idea…"/>
                <input type="url" value={draft.external_url} onChange={e => setEntryDrafts({ ...entryDrafts, [prompt.id]: { ...draft, external_url: e.target.value } })} placeholder="Optional link to your work (external)"/>
                <button className="magazine-community-button" disabled={busy === "entry-" + prompt.id}>{own ? "Update my contribution" : "Submit contribution"}</button>
              </form><div className="magazine-prompt-entry-list">{promptEntries.map(entry => <article key={entry.id}><strong>{entry.title}</strong><p>{entry.response}</p>{entry.external_url && <a href={entry.external_url} target="_blank" rel="noreferrer">View contribution ↗</a>}</article>)}</div>{promptEntries.map(entry => <MagazineComments key={entry.id} targetType="prompt_entry" targetId={entry.id} isAdmin={isAdmin}/>)}<small>{promptEntries.length} community contribution{promptEntries.length === 1 ? "" : "s"}</small>
            </article>;
          }) : <div className="magazine-community-empty">The next monthly theme will appear here when the editorial team publishes it.</div>}
          {isAdmin && <details className="magazine-admin-details"><summary><Plus size={15}/> Publish a monthly theme</summary><form onSubmit={createPrompt} className="magazine-inline-form"><label>Month<input type="date" required value={promptForm.month_start} onChange={e => setPromptForm({ ...promptForm, month_start: e.target.value })}/></label><input required value={promptForm.title} onChange={e => setPromptForm({ ...promptForm, title: e.target.value })} placeholder="Theme title"/><input value={promptForm.description} onChange={e => setPromptForm({ ...promptForm, description: e.target.value })} placeholder="Short introduction"/><textarea required rows={3} value={promptForm.prompt_text} onChange={e => setPromptForm({ ...promptForm, prompt_text: e.target.value })} placeholder="The monthly prompt…"/><button className="magazine-community-button" disabled={busy === "prompt"}>Publish theme</button></form></details>}
        </section>
        <section className="magazine-community-card">
          <div className="magazine-community-card-title"><div><span className="magazine-eyebrow">YOU DECIDE</span><h3>Reader votes</h3><p>Vote on upcoming themes, features and editorial choices.</p></div><Vote/></div>
          {activePolls.length ? activePolls.map(poll => {
            const mine = votes.find(v => v.poll_id === poll.id && v.user_id === user.id);
            const total = votes.filter(v => v.poll_id === poll.id).length;
            return <article className="magazine-poll-item" key={poll.id}><h4>{poll.title}</h4>{poll.description && <p>{poll.description}</p>}
              <div className="magazine-poll-options">{poll.options.map((option, index) => { const count = votes.filter(v => v.poll_id === poll.id && v.option_index === index).length; return <button key={index} className={mine?.option_index === index ? "chosen" : ""} disabled={busy === "vote-" + poll.id || (poll.closes_at ? new Date(poll.closes_at).getTime() < Date.now() : false)} onClick={() => void castVote(poll.id, index)}><span>{option}</span><b>{total ? Math.round(count / total * 100) : 0}%</b><i style={{ width: (total ? count / total * 100 : 0) + "%" }}/></button>; })}</div>
              <small>{total} vote{total === 1 ? "" : "s"}{mine ? " · Your vote is saved" : ""}{poll.closes_at ? " · Closes " + fmtDate(poll.closes_at) : ""}</small>
            </article>;
          }) : <div className="magazine-community-empty">Reader votes will appear here when a new poll opens.</div>}
          {isAdmin && <details className="magazine-admin-details"><summary><Plus size={15}/> Create a reader vote</summary><form onSubmit={createPoll} className="magazine-inline-form"><input required value={pollForm.title} onChange={e => setPollForm({ ...pollForm, title: e.target.value })} placeholder="Poll question"/><textarea value={pollForm.description} onChange={e => setPollForm({ ...pollForm, description: e.target.value })} rows={2} placeholder="What are readers voting on?"/><textarea required rows={4} value={pollForm.options} onChange={e => setPollForm({ ...pollForm, options: e.target.value })} placeholder={"Option 1\nOption 2\nOption 3 (optional)"} /><label>Voting closes<input type="datetime-local" value={pollForm.closes_at} onChange={e => setPollForm({ ...pollForm, closes_at: e.target.value })}/></label><button className="magazine-community-button" disabled={busy === "poll"}>Open reader vote</button></form></details>}
        </section>
      </div>
      <section className="magazine-community-card magazine-reading-card">
        <div className="magazine-community-card-title"><div><span className="magazine-eyebrow">READ TOGETHER</span><h3>Launch reading parties</h3><p>Join a live online gathering when a new issue drops. The host can add an external meeting link; no video files are stored in Space.</p></div><Users/></div>
        {upcomingParties.length ? <div className="magazine-party-list">{upcomingParties.map(party => { const my = rsvps.find(r => r.party_id === party.id && r.user_id === user.id); const count = rsvps.filter(r => r.party_id === party.id && r.response === "going").length; const issue = issues.find(i => i.id === party.issue_id); return <article className="magazine-party-item" key={party.id}><div className="magazine-party-date"><CalendarDays/><strong>{new Date(party.starts_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: party.timezone })}</strong></div><div className="magazine-party-copy"><h4>{party.title}</h4><p>{party.description}</p><small><Clock3 size={13}/>{fmtDate(party.starts_at, party.timezone)} · {party.timezone}{issue ? " · " + issue.issue_number + " — " + issue.title : ""}</small><small><Users size={13}/>{count} going</small></div><div className="magazine-party-actions"><button className={my?.response === "going" ? "chosen" : ""} onClick={() => void rsvp(party.id, "going")}>I'm going</button><button className={my?.response === "interested" ? "chosen" : ""} onClick={() => void rsvp(party.id, "interested")}>Interested</button>{party.meeting_url && <a href={party.meeting_url} target="_blank" rel="noreferrer">Meeting link ↗</a>}</div><MagazineComments targetType="reading_party" targetId={party.id} isAdmin={isAdmin}/></article>; })}</div> : <div className="magazine-community-empty">No reading party scheduled yet. Watch this space for the next issue launch gathering.</div>}
        {isAdmin && <details className="magazine-admin-details"><summary><Plus size={15}/> Schedule a reading party</summary><form onSubmit={createParty} className="magazine-inline-form magazine-party-form"><input required value={partyForm.title} onChange={e => setPartyForm({ ...partyForm, title: e.target.value })} placeholder="Reading party title"/><textarea rows={2} value={partyForm.description} onChange={e => setPartyForm({ ...partyForm, description: e.target.value })} placeholder="Details, what to bring, how it works…"/><label>Magazine issue<select value={partyForm.issue_id} onChange={e => setPartyForm({ ...partyForm, issue_id: e.target.value })}><option value="">General magazine hangout</option>{issues.map(i => <option key={i.id} value={i.id}>{i.issue_number} — {i.title}</option>)}</select></label><label>Date and time<input required type="datetime-local" value={partyForm.starts_at} onChange={e => setPartyForm({ ...partyForm, starts_at: e.target.value })}/></label><label>Timezone<input required value={partyForm.timezone} onChange={e => setPartyForm({ ...partyForm, timezone: e.target.value })} placeholder="Asia/Kolkata"/></label><label>External meeting URL<input type="url" value={partyForm.meeting_url} onChange={e => setPartyForm({ ...partyForm, meeting_url: e.target.value })} placeholder="Optional Google Meet / Zoom link"/></label><button className="magazine-community-button" disabled={busy === "party"}>Schedule party</button></form></details>}
      </section>
      <section className="magazine-community-card magazine-badges-card">
        <div className="magazine-community-card-title"><div><span className="magazine-eyebrow">A LITTLE RECOGNITION</span><h3>Contributor badges</h3><p>Celebrate the LYKYOUs who help make each edition possible.</p></div><Crown/></div>
        <div className="magazine-badge-display"><span><BookOpen/> <b>Magazine Contributor</b><small>For contributing to an issue or editorial feature.</small></span><span><Crown/> <b>Featured Contributor</b><small>For an outstanding featured contribution.</small></span><span><MessageSquareText/> <b>Magazine Reader</b><small>For joining reading activities and launch parties.</small></span></div>
        {isAdmin && <details className="magazine-admin-details"><summary><Plus size={15}/> Award a contributor badge</summary><form onSubmit={awardBadge} className="magazine-inline-form magazine-badge-form"><label>Member<select required value={badgeForm.user_id} onChange={e => setBadgeForm({ ...badgeForm, user_id: e.target.value })}><option value="">Choose a member</option>{members.map(m => <option key={m.id} value={m.id}>{m.display_name} (@{m.username})</option>)}</select></label><label>Badge<select value={badgeForm.badge_id} onChange={e => setBadgeForm({ ...badgeForm, badge_id: e.target.value })}><option value="magazine_contributor">Magazine Contributor</option><option value="magazine_featured_contributor">Featured Contributor</option><option value="magazine_reader">Magazine Reader</option></select></label><input value={badgeForm.award_note} onChange={e => setBadgeForm({ ...badgeForm, award_note: e.target.value })} placeholder="Optional award note"/><button className="magazine-community-button" disabled={busy === "badge"}>Award badge</button></form></details>}
        <p className="magazine-badge-note"><Check size={14}/> Badges are added to the member's existing LYKYOU Space profile recognition.</p>
      </section>
    </>}
  </section>;
}


export function MagazineComments({ targetType, targetId, isAdmin = false }: { targetType: "issue" | "prompt_entry" | "reading_party"; targetId: string; isAdmin?: boolean }) {
  const { user } = useAuth();
  const [comments, setComments] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const loadComments = useCallback(async () => {
    if (!supabase) return;
    const { data, error: loadError } = await supabase.from("magazine_comments").select("id,target_type,target_id,user_id,parent_comment_id,body,created_at,updated_at").eq("target_type", targetType).eq("target_id", targetId).order("created_at", { ascending: true });
    if (loadError) { setError(loadError.message); return; }
    const rows = data ?? []; setComments(rows);
    const ids = [...new Set(rows.map(row => row.user_id))];
    if (ids.length) {
      const { data: people } = await supabase.from("profiles").select("id,username,display_name").in("id", ids);
      setProfiles(Object.fromEntries((people ?? []).map(person => [person.id, person])));
    }
  }, [targetType, targetId]);
  useEffect(() => { void loadComments(); }, [loadComments]);
  async function save(body: string, parentId: string | null = null) {
    if (!supabase || !user || !body.trim()) return;
    setBusy(true); setError("");
    const { error: saveError } = await supabase.from("magazine_comments").insert({ target_type: targetType, target_id: targetId, user_id: user.id, parent_comment_id: parentId, body: body.trim() });
    if (saveError) setError(saveError.message); else { setDraft(""); setReplyDraft(""); setReplyTo(null); await loadComments(); }
    setBusy(false);
  }
  async function updateComment(id: string) {
    if (!supabase || !editDraft.trim()) return;
    setBusy(true);
    const { error: updateError } = await supabase.from("magazine_comments").update({ body: editDraft.trim(), updated_at: new Date().toISOString() }).eq("id", id);
    if (updateError) setError(updateError.message); else { setEditingId(null); setEditDraft(""); await loadComments(); }
    setBusy(false);
  }
  async function removeComment(id: string) {
    if (!supabase || !window.confirm("Delete this comment?")) return;
    const { error: deleteError } = await supabase.from("magazine_comments").delete().eq("id", id);
    if (deleteError) setError(deleteError.message); else await loadComments();
  }
  const roots = comments.filter(comment => !comment.parent_comment_id);
  const replies = (id: string) => comments.filter(comment => comment.parent_comment_id === id);
  const commentNode = (comment: any, isReply = false) => {
    const person = profiles[comment.user_id];
    const own = user?.id === comment.user_id;
    return <article className={isReply ? "magazine-comment magazine-comment-reply" : "magazine-comment"} key={comment.id}>
      <div className="magazine-comment-meta"><b>{person?.display_name || person?.username || "LYKYOU"}</b><time>{new Date(comment.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>{comment.updated_at !== comment.created_at && <small>edited</small>}</div>
      {editingId === comment.id ? <div className="magazine-comment-editor"><textarea rows={3} value={editDraft} onChange={e => setEditDraft(e.target.value)}/><button disabled={busy} onClick={() => void updateComment(comment.id)}>Save</button><button onClick={() => setEditingId(null)}>Cancel</button></div> : <p>{comment.body}</p>}
      <div className="magazine-comment-actions">{!isReply && <button onClick={() => { setReplyTo(replyTo === comment.id ? null : comment.id); setReplyDraft(""); }}>Reply</button>}{own && <button onClick={() => { setEditingId(comment.id); setEditDraft(comment.body); }}>Edit</button>}{(own || isAdmin) && <button onClick={() => void removeComment(comment.id)}>Delete</button>}</div>
      {!isReply && replies(comment.id).map(reply => commentNode(reply, true))}
      {!isReply && replyTo === comment.id && <div className="magazine-comment-reply-form"><textarea rows={2} maxLength={2000} value={replyDraft} onChange={e => setReplyDraft(e.target.value)} placeholder="Write a reply…"/><button disabled={busy || !replyDraft.trim()} onClick={() => void save(replyDraft, comment.id)}>Post reply</button></div>}
    </article>;
  };
  if (!user) return <div className="magazine-comments-signin">Sign in to join the discussion.</div>;
  return <section className="magazine-comments">
    <button className="magazine-comments-toggle" onClick={() => setExpanded(!expanded)}><MessageSquareText size={14}/>{expanded ? "Hide discussion" : "Comments"} <span>{comments.length}</span></button>
    {expanded && <div className="magazine-comments-body">
      {error && <p className="magazine-comments-error">{error}</p>}
      {roots.length ? roots.map(comment => commentNode(comment)) : <p className="magazine-comments-empty">No comments yet. Start the conversation.</p>}
      <div className="magazine-comment-compose"><textarea rows={2} maxLength={2000} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Add to the discussion…"/><button disabled={busy || !draft.trim()} onClick={() => void save(draft)}>Post comment</button></div>
    </div>}
  </section>;
}
