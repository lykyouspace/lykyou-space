import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { ArrowDownToLine, BookOpen, CalendarDays, ExternalLink, FileText, Globe, Plus, Users, Search, Sparkles, X } from "lucide-react";
import { useAuth, useStaffRole } from "../lib/auth";
import { supabase } from "../lib/supabase";
import "./magazine-page.css";
import MagazineCommunityFeatures, { MagazineComments } from "./MagazineCommunityFeatures";

type Issue = {
  id: string;
  issue_number: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  cover_url: string | null;
  pdf_url: string;
  published_at: string | null;
  status: "draft" | "published" | "archived";
  display_order: number;
  created_at: string;
};

const emptyForm = {
  issue_number: "",
  title: "",
  subtitle: "",
  description: "",
  cover_url: "",
  pdf_url: "",
  published_at: new Date().toISOString().slice(0, 10),
  status: "draft" as "draft" | "published",
  display_order: "0",
};

function driveId(url: string) {
  return url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?.*?id=)([a-zA-Z0-9_-]+)/)?.[1]
    ?? url.match(/[?&]id=([a-zA-Z0-9_-]+)/)?.[1]
    ?? null;
}

function readerUrl(url: string) {
  const id = driveId(url);
  if (id) return `https://drive.google.com/file/d/${id}/preview`;
  const archive = url.match(/archive\.org\/details\/([^/?#]+)/);
  if (archive) return `https://archive.org/embed/${archive[1]}`;
  return url;
}

function downloadUrl(url: string) {
  const id = driveId(url);
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : url;
}

function dateLabel(value: string | null) {
  if (!value) return "Release date to be announced";
  return new Date(value + "T12:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export default function MagazinePage() {
  const { user, configured } = useAuth();
  const { isAdmin } = useStaffRole();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Issue | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const loadIssues = useCallback(async () => {
    if (!configured || !supabase) {
      setIssues([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from("magazine_issues")
      .select("id,issue_number,title,subtitle,description,cover_url,pdf_url,published_at,status,display_order,created_at")
      .order("display_order", { ascending: true })
      .order("published_at", { ascending: false, nullsFirst: false });
    if (error) setNotice("Magazine library could not load: " + error.message);
    setIssues((data ?? []) as Issue[]);
    setLoading(false);
  }, [configured]);

  useEffect(() => { void loadIssues(); }, [loadIssues]);

  const visibleIssues = useMemo(() => {
    const allowed = issues.filter((issue) => isAdmin || issue.status !== "draft");
    const query = search.trim().toLowerCase();
    if (!query) return allowed;
    return allowed.filter((issue) => [issue.issue_number, issue.title, issue.subtitle, issue.description]
      .some((value) => value?.toLowerCase().includes(query)));
  }, [issues, isAdmin, search]);

  const published = visibleIssues.filter((issue) => issue.status === "published");
  const featured = published[0] ?? null;

  function startNew() {
    setEditing(null);
    setForm({ ...emptyForm, issue_number: `ISSUE ${String(issues.length + 1).padStart(3, "0")}` });
    setFormOpen(true);
    setNotice("");
  }

  function startEdit(issue: Issue) {
    setEditing(issue.id);
    setForm({
      issue_number: issue.issue_number,
      title: issue.title,
      subtitle: issue.subtitle ?? "",
      description: issue.description ?? "",
      cover_url: issue.cover_url ?? "",
      pdf_url: issue.pdf_url,
      published_at: issue.published_at ?? "",
      status: issue.status === "published" ? "published" : "draft",
      display_order: String(issue.display_order ?? 0),
    });
    setFormOpen(true);
    setNotice("");
  }

  async function saveIssue(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !user || !isAdmin) return;
    try {
      new URL(form.pdf_url.trim());
      if (form.cover_url.trim()) new URL(form.cover_url.trim());
    } catch {
      setNotice("Enter a valid PDF link and, if supplied, a valid cover image URL.");
      return;
    }
    setBusy(true);
    setNotice("");
    const payload = {
      issue_number: form.issue_number.trim(),
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      description: form.description.trim() || null,
      cover_url: form.cover_url.trim() || null,
      pdf_url: form.pdf_url.trim(),
      published_at: form.published_at || null,
      status: form.status,
      display_order: Number(form.display_order) || 0,
      ...(!editing ? { created_by: user.id } : {}),
    };
    const result = editing
      ? await supabase.from("magazine_issues").update(payload).eq("id", editing)
      : await supabase.from("magazine_issues").insert(payload);
    if (result.error) setNotice(result.error.message);
    else {
      setNotice(editing ? "Magazine issue updated." : "Magazine issue added to the library.");
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm);
      await loadIssues();
    }
    setBusy(false);
  }

  async function archiveIssue(issue: Issue) {
    if (!supabase || !isAdmin) return;
    const { error } = await supabase.from("magazine_issues").update({ status: "archived" }).eq("id", issue.id);
    if (error) setNotice(error.message);
    else {
      setNotice(`${issue.issue_number} moved to the archive.`);
      if (selected?.id === issue.id) setSelected(null);
      await loadIssues();
    }
  }

  const card = (issue: Issue, featuredCard = false) => (
    <article className={`magazine-issue-card ${featuredCard ? "magazine-featured-card" : ""}`} key={issue.id}>
      <button className="magazine-cover-button" onClick={() => setSelected(issue)} aria-label={`Open ${issue.title}`}>
        {issue.cover_url
          ? <img className="magazine-cover" src={issue.cover_url} alt={`${issue.issue_number} cover`} loading="lazy"/>
          : <span className="magazine-cover magazine-cover-placeholder"><span>LYKYOU</span><strong>MAGAZINE</strong><i>✦</i><small>{issue.issue_number}</small></span>}
        {issue.status !== "published" && (isAdmin || issue.status === "archived") && <span className={`magazine-status status-${issue.status}`}>{issue.status}</span>}
      </button>
      <div className="magazine-card-copy">
        <span className="magazine-issue-kicker">{issue.issue_number}</span>
        <h3>{issue.title}</h3>
        {issue.subtitle && <p>{issue.subtitle}</p>}
        <small>{dateLabel(issue.published_at)}</small>
        <div className="magazine-card-actions">
          <button className="magazine-read-button" onClick={() => setSelected(issue)}><BookOpen size={15}/> Read issue</button>
          {isAdmin && <button className="magazine-edit-button" onClick={() => startEdit(issue)}>Edit</button>}
          {isAdmin && issue.status === "published" && <button className="magazine-edit-button" onClick={() => void archiveIssue(issue)}>Archive</button>}
        </div>
      </div>
      <MagazineComments targetType="issue" targetId={issue.id} isAdmin={isAdmin}/>
    </article>
  );

  return <div className="magazine-page">
    <section className="magazine-hero">
      <div className="magazine-hero-copy">
        <span className="magazine-eyebrow"><Sparkles size={13}/> THE LYKYOU EDITORIAL SPACE</span>
        <h1>LYKYOU <em>Magazine</em></h1>
        <p>Stories, creativity and fandom moments — collected in one place for LYKYOUs everywhere.</p>
        <div className="magazine-hero-meta"><span><BookOpen size={15}/> Digital issues</span><span><Globe size={15}/> Worldwide contributors</span></div>
      </div>
      <div className="magazine-hero-art" aria-hidden="true"><span className="magazine-orbit orbit-one"/><span className="magazine-orbit orbit-two"/><b>LYKYOU<br/>MAGAZINE</b><i>✦</i></div>
    </section>

    {notice && <div className="magazine-notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss notice"><X size={15}/></button></div>}

    {isAdmin && <section className="magazine-admin-tools">
      <div><span className="magazine-eyebrow">EDITORIAL DESK</span><strong>Manage magazine issues</strong><p>Add an issue using its external PDF and cover links. The files themselves stay outside Supabase.</p></div>
      <button className="magazine-primary-button" onClick={startNew}><Plus size={16}/> Add an issue</button>
    </section>}

    {formOpen && isAdmin && <form className="magazine-publish-form" onSubmit={saveIssue}>
      <div className="magazine-form-heading"><div><span className="magazine-eyebrow">{editing ? "UPDATE ISSUE" : "NEW PUBLICATION"}</span><h2>{editing ? "Edit magazine issue" : "Add to the library"}</h2></div><button type="button" className="magazine-icon-button" onClick={() => setFormOpen(false)} aria-label="Close form"><X size={18}/></button></div>
      <div className="magazine-form-grid">
        <label>Issue number<input required maxLength={40} value={form.issue_number} onChange={e => setForm({...form,issue_number:e.target.value})} placeholder="ISSUE 001"/></label>
        <label>Issue title<input required maxLength={140} value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder="The LYKN group issue"/></label>
        <label className="wide">Subtitle<input maxLength={180} value={form.subtitle} onChange={e => setForm({...form,subtitle:e.target.value})} placeholder="A short line about this edition"/></label>
        <label className="wide">Description<textarea rows={3} maxLength={1200} value={form.description} onChange={e => setForm({...form,description:e.target.value})} placeholder="What's inside this issue?"/></label>
        <label className="wide">PDF link (Google Drive or Internet Archive)<input type="url" required value={form.pdf_url} onChange={e => setForm({...form,pdf_url:e.target.value})} placeholder="https://drive.google.com/file/d/.../view"/></label>
        <label className="wide">Cover image URL (external)<input type="url" value={form.cover_url} onChange={e => setForm({...form,cover_url:e.target.value})} placeholder="Paste a publicly accessible cover image URL"/></label>
        <label>Release date<input type="date" value={form.published_at} onChange={e => setForm({...form,published_at:e.target.value})}/></label>
        <label>Display order<input type="number" value={form.display_order} onChange={e => setForm({...form,display_order:e.target.value})}/></label>
        <label>Visibility<select value={form.status} onChange={e => setForm({...form,status:e.target.value as "draft"|"published"})}><option value="draft">Save as draft</option><option value="published">Publish now</option></select></label>
      </div>
      <div className="magazine-form-footer"><span>PDFs and cover images are linked from external hosting — no magazine files are uploaded to Supabase.</span><button className="magazine-primary-button" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Save issue"}</button></div>
    </form>}

    {featured && <section className="magazine-featured">
      <div className="magazine-section-heading"><div><span className="magazine-eyebrow">LATEST EDITION</span><h2>On the cover</h2></div><span className="magazine-live-count">{published.length} {published.length === 1 ? "issue" : "issues"} published</span></div>
      <div className="magazine-featured-layout">
        <button className="magazine-featured-cover" onClick={() => setSelected(featured)} aria-label={`Read ${featured.title}`}>
          {featured.cover_url ? <img src={featured.cover_url} alt={`${featured.issue_number} cover`}/> : <span className="magazine-cover-placeholder"><span>LYKYOU</span><strong>MAGAZINE</strong><i>✦</i><small>{featured.issue_number}</small></span>}
        </button>
        <div className="magazine-featured-copy"><span className="magazine-issue-kicker">{featured.issue_number} · FEATURED ISSUE</span><h3>{featured.title}</h3>{featured.subtitle && <h4>{featured.subtitle}</h4>}<p>{featured.description || "A new collection of stories and fandom moments from LYKYOUs around the world."}</p><span className="magazine-featured-date"><CalendarDays size={15}/>{dateLabel(featured.published_at)}</span><div className="magazine-featured-actions"><button className="magazine-primary-button" onClick={() => setSelected(featured)}><BookOpen size={16}/> Read online</button><a className="magazine-secondary-button" href={downloadUrl(featured.pdf_url)} target="_blank" rel="noreferrer"><ArrowDownToLine size={16}/> Download PDF</a></div></div>
      </div>
    </section>}

    <section className="magazine-library">
      <div className="magazine-section-heading"><div><span className="magazine-eyebrow">THE COLLECTION</span><h2>Magazine Shelf</h2><p>Browse every published edition and revisit earlier issues.</p></div><label className="magazine-search"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search issues…" aria-label="Search magazine issues"/></label></div>
      {loading ? <div className="magazine-empty"><Sparkles size={23}/><strong>Opening the magazine library…</strong></div>
        : visibleIssues.length === 0 ? <div className="magazine-coming-soon">
          <div className="magazine-coming-soon-art"><span>✦</span><strong>LYKYOU</strong><b>MAGAZINE</b><small>ISSUE 001 · IN THE MAKING</small></div>
          <div className="magazine-coming-soon-copy"><span className="magazine-eyebrow">THE FIRST EDITION IS IN THE WORKS</span><h3>Something worth turning the page for.</h3>
            <p>LYKYOU Magazine is being planned as a digital magazine made with LYKYOUs around the world. We're building the editorial team before opening the first issue for contributions.</p>
            <div className="magazine-coming-soon-facts"><span><BookOpen size={15}/> English-language digital PDF</span><span><Users size={15}/> Worldwide LYKYOU contributors</span><span><FileText size={15}/> Instagram previews</span></div>
            <div className="magazine-coming-soon-issue"><small>FIRST ISSUE</small><strong>ISSUE 001 · LYKN GROUP COVER</strong><span>Interviews, fan stories, creative pages and community features are being shaped for the launch.</span></div>
            <div className="magazine-coming-soon-status"><span className="magazine-status-pulse"/> Editorial team formation · In progress</div>
          </div>
        </div>
        : <div className="magazine-grid">{visibleIssues.map(issue => card(issue))}</div>}
    </section>

    <MagazineCommunityFeatures />

    <section className="magazine-footer-note"><Sparkles size={17}/><p>Made for LYKYOUs everywhere · An independent digital publication by the LYKYOU community.</p></section>

    {selected && <div className="magazine-reader-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}>
      <section className="magazine-reader" role="dialog" aria-modal="true" aria-label={selected.title}>
        <header><div><span className="magazine-issue-kicker">{selected.issue_number}</span><strong>{selected.title}</strong></div><div className="magazine-reader-actions"><a href={downloadUrl(selected.pdf_url)} target="_blank" rel="noreferrer"><ArrowDownToLine size={15}/> Download</a><a href={selected.pdf_url} target="_blank" rel="noreferrer"><ExternalLink size={15}/> Open PDF</a><button onClick={() => setSelected(null)} aria-label="Close reader"><X size={19}/></button></div></header>
        <div className="magazine-reader-frame"><iframe src={readerUrl(selected.pdf_url)} title={`${selected.title} PDF reader`} allow="autoplay" loading="lazy"/></div>
        <p className="magazine-reader-hint">If the preview doesn't load, use Open PDF or Download. Some hosts may ask you to open the file in a new tab.</p>
      </section>
    </div>}
  </div>;
}
