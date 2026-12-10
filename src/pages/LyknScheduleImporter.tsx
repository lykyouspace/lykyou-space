import { useMemo, useState } from "react";
import { CalendarPlus, ClipboardPaste, Sparkles } from "lucide-react";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";

type ScheduleDraft = {
  id: number;
  day: number;
  dayEnd?: number;
  time: string;
  title: string;
  location: string;
  member: string;
  updated: boolean;
  timeIsTba: boolean;
  hour: number;
  minute: number;
  offset: number;
};

const MEMBERS = ["LYKN", "WILLIAM", "LEGO", "NUT", "HONG", "TUI"];

function parseSchedule(raw: string): ScheduleDraft[] {
  const blocks = raw.split(/\n\s*\n+/).map((part) => part.trim()).filter(Boolean);
  const parsed: ScheduleDraft[] = [];
  for (const block of blocks) {
    const lines = block.split(/\n/).map((line) => line.trim()).filter(Boolean);
    if (!lines.length) continue;
    const first = lines[0].replace(/^\*+|\*+$/g, "");
    const head = first.match(/^(\d{1,2})(?:\s*[-–—]\s*(\d{1,2}))?\s*\|\s*(.*)$/);
    if (!head) continue;
    const day = Number(head[1]);
    if (day < 1 || day > 31) continue;
    const dayEnd = head[2] ? Number(head[2]) : undefined;
    const timeText = head[3] || "";
    const hasTimeToken = /TBA|\b\d{1,2}(?:[.:]\d{2})?\s*(?:A\.?M\.?|P\.?M\.?)/i.test(timeText);
    const body = lines.slice(1).join(" | ");
    const pieces = [hasTimeToken ? timeText : "", hasTimeToken ? body : [timeText, body].filter(Boolean).join(" | ")].filter(Boolean).join(" | ").split("|").map((part) => part.trim()).filter(Boolean);
    const artistPart = pieces.find((part) => /^artist\s*:/i.test(part)) || "";
    const memberText = artistPart.replace(/^artist\s*:/i, "").replace(/\*+/g, "").trim();
    const memberNames = MEMBERS.filter((name) => new RegExp("(^|[^A-Z])" + name + "([^A-Z]|$)", "i").test(memberText));
    const assignedMembers = memberNames.length ? memberNames : ["LYKN"];
    const updated = /\[\s*UPDATE\s*\]/i.test(block);
    const clean = pieces.filter((part) => !/^artist\s*:/i.test(part)).map((part) => part.replace(/\[\s*UPDATE\s*\]/gi, "").replace(/\*+/g, "").trim()).filter(Boolean);
    let time = "TBA";
    let hour = 0;
    let minute = 0;
    let offset = 7;
    let timeIsTba = true;
    const timeMatch = timeText.match(/(\d{1,2})(?:[.:](\d{2}))?\s*(A\.?M\.?|P\.?M\.?)?/i);
    if (timeMatch && !/TBA/i.test(timeText)) {
      hour = Number(timeMatch[1]);
      minute = Number(timeMatch[2] || 0);
      const meridiem = (timeMatch[3] || "").replace(/\./g, "").toUpperCase();
      if (meridiem === "PM" && hour < 12) hour += 12;
      if (meridiem === "AM" && hour === 12) hour = 0;
      const offsetMatch = timeText.match(/GMT\s*([+-])\s*(\d{1,2})(?::?(\d{2}))?/i);
      if (offsetMatch) offset = (offsetMatch[1] === "-" ? -1 : 1) * (Number(offsetMatch[2]) + Number(offsetMatch[3] || 0) / 60);
      time = String(hour % 12 || 12) + ":" + String(minute).padStart(2, "0") + (hour >= 12 ? " PM" : " AM") + " (GMT" + (offset >= 0 ? "+" : "") + offset + ")";
      timeIsTba = false;
    }
    const detailParts = clean.slice(hasTimeToken ? 1 : 0);
    const title = detailParts[0] || "Schedule entry";
    const location = detailParts.slice(1).join(" · ");
    for (const member of assignedMembers) parsed.push({ id: parsed.length + 1, day, dayEnd, time, title, location, member, updated, timeIsTba, hour, minute, offset });
  }
  return parsed;
}

function startsAt(item: ScheduleDraft, year: number, month: number) {
  const utc = Date.UTC(year, month - 1, item.day, item.hour, item.minute) - item.offset * 60 * 60 * 1000;
  return new Date(utc).toISOString();
}

export default function LyknScheduleImporter() {
  const { user } = useAuth();
  const now = new Date();
  const [raw, setRaw] = useState("");
  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [drafts, setDrafts] = useState<ScheduleDraft[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const parsedCount = useMemo(() => drafts.length, [drafts]);

  function prepare() {
    setError("");
    const result = parseSchedule(raw);
    if (!result.length) {
      setError("I couldn't identify any dated entries. Keep each event in a separate paragraph, starting with a day followed by |.");
      setDrafts([]);
      return;
    }
    setDrafts(result);
    setNotice(result.length + " entries ready for review. Check the date, artist and event details before publishing.");
  }

  function editDraft(id: number, patch: Partial<ScheduleDraft>) {
    setDrafts((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  async function publishAll() {
    if (!supabase || !user || !drafts.length) return;
    const y = Number(year);
    const m = Number(month);
    if (!Number.isInteger(y) || y < 2020 || y > 2100 || !Number.isInteger(m) || m < 1 || m > 12) {
      setError("Enter a valid month and year.");
      return;
    }
    const invalid = drafts.find((item) => item.day < 1 || item.day > new Date(y, m, 0).getDate() || !item.title.trim());
    if (invalid) {
      setError("Check the day and title for every entry. At least one entry has an invalid date or an empty title.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data: existing, error: loadError } = await supabase.from("lykn_schedule_entries")
        .select("id,member_name,title,starts_at").eq("status", "published").gte("starts_at", new Date(y, m - 1, 1).toISOString())
        .lt("starts_at", new Date(y, m, 1).toISOString()).limit(500);
      if (loadError) throw loadError;
      const rows = drafts.map((item) => ({
        member_name: item.member,
        title: item.title.trim() + (item.dayEnd ? " ( " + item.day + "–" + item.dayEnd + " " + new Date(y, m - 1).toLocaleString("en", { month: "short" }) + " )" : ""),
        starts_at: startsAt(item, y, m),
        timezone: item.timeIsTba ? "Asia/Bangkok" : "Asia/Bangkok",
        time_is_tba: item.timeIsTba,
        location_text: item.location.trim() || null,
        source_url: null,
        source_label: (item.updated ? "Updated · " : "") + (item.timeIsTba ? "Time TBA" : item.time),
        status: "published",
        created_by: user.id,
        published_at: new Date().toISOString(),
      }));
      const dateKey = (value: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
      const baseTitle = (value: string) => value.replace(/\s*\(\s*\d+–\d+\s+\w+\s*\)$/, "").trim().toLowerCase();
      const toInsert: typeof rows = [];
      const toUpdate: Array<{ id: string; row: typeof rows[number] }> = [];
      let skipped = 0;
      for (const row of rows) {
        const match = (existing ?? []).find((old: any) =>
          old.member_name === row.member_name &&
          baseTitle(old.title) === baseTitle(row.title) &&
          dateKey(old.starts_at) === dateKey(row.starts_at)
        );
        if (!match) toInsert.push(row);
        else if (drafts.find((draft) => draft.member === row.member_name && draft.title.trim() === row.title.replace(/\s*\(\s*\d+–\d+\s+\w+\s*\)$/, "").trim() && draft.updated)) {
          toUpdate.push({ id: match.id, row });
        } else skipped++;
      }
      for (const item of toUpdate) {
        const { id, ...values } = item.row;
        const { error: updateError } = await supabase.from("lykn_schedule_entries").update(values).eq("id", item.id);
        if (updateError) throw updateError;
      }
      if (toInsert.length) {
        const { error: insertError } = await supabase.from("lykn_schedule_entries").insert(toInsert);
        if (insertError) throw insertError;
      }
      if (!toInsert.length && !toUpdate.length) {
        setNotice("These entries already appear to be published. No duplicates were added.");
        return;
      }
      setNotice("Published " + toInsert.length + " new entr" + (toInsert.length === 1 ? "y" : "ies") + " and updated " + toUpdate.length + " existing entr" + (toUpdate.length === 1 ? "y" : "ies") + "." + (skipped ? " Skipped " + skipped + " unchanged duplicate(s)." : ""));
      setDrafts([]);
      setRaw("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The schedule could not be published.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="admin-hq-section lykn-bulk-importer">
    <div className="admin-section-heading"><div><h3><CalendarPlus size={18}/> Bulk LYKN schedule importer</h3><p>Paste a whole group-chat schedule, review the entries, then publish them together to LYKN Updates → Schedule Sync.</p></div><ClipboardPaste size={20}/></div>
    <div className="lykn-import-controls">
      <label>Schedule month<select value={month} onChange={(event) => setMonth(event.target.value)}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(2000, index, 1).toLocaleString("en", { month: "long" })}</option>)}</select></label>
      <label>Year<input type="number" min="2020" max="2100" value={year} onChange={(event) => setYear(event.target.value)}/></label>
    </div>
    <label className="lykn-import-paste-label">Paste schedule text<textarea value={raw} onChange={(event) => setRaw(event.target.value)} rows={9} placeholder={"04 | 6.00 P.M. (GMT+7)\nEvent title | Venue / platform | Artist : WILLIAM\n\n05 | TBA\nAnother event | Artist : LYKN"} /></label>
    <div className="lykn-import-actions"><button className="button-outline" type="button" onClick={prepare} disabled={!raw.trim() || busy}><Sparkles size={15}/> Organise & preview</button><button className="button-outline" type="button" onClick={() => { setRaw(""); setDrafts([]); setNotice(""); setError(""); }} disabled={busy}>Clear</button></div>
    {error && <p className="auth-message error" role="alert">{error}</p>}
    {notice && <p className="auth-message success" role="status">{notice}</p>}
    {drafts.length > 0 && <div className="lykn-import-preview">
      <div className="lykn-import-preview-heading"><strong>Review before publishing</strong><span>{parsedCount} entries</span></div>
      {drafts.map((item) => <article className="lykn-import-row" key={item.id}>
        <div className="lykn-import-row-top"><strong>{String(item.day).padStart(2, "0")}{item.dayEnd ? "–" + String(item.dayEnd).padStart(2, "0") : ""} {new Date(2000, Number(month) - 1, 1).toLocaleString("en", { month: "short" })}</strong>{item.updated && <span>UPDATED</span>}</div>
        <input aria-label="Event title" value={item.title} onChange={(event) => editDraft(item.id, { title: event.target.value })}/>
        <div className="lykn-import-row-fields"><select aria-label="Artist" value={item.member} onChange={(event) => editDraft(item.id, { member: event.target.value })}>{MEMBERS.map((name) => <option key={name} value={name}>{name}</option>)}</select><input aria-label="Time" value={item.time} onChange={(event) => editDraft(item.id, { time: event.target.value })}/></div>
        <input aria-label="Venue or platform" value={item.location} onChange={(event) => editDraft(item.id, { location: event.target.value })} placeholder="Venue / platform / details"/>
        <button type="button" className="lykn-import-remove" onClick={() => setDrafts((current) => current.filter((draft) => draft.id !== item.id))}>Remove entry</button>
      </article>)}
      <button className="button-primary" type="button" onClick={() => void publishAll()} disabled={busy || !drafts.length}>{busy ? "Publishing schedule…" : "Publish " + drafts.length + " entries together"}</button>
      <small>Entries are published to the schedule board. Existing matching entries are skipped to reduce duplicates. No source link is required for this bulk import.</small>
    </div>}
  </section>;
}
