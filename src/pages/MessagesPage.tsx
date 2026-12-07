import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Bookmark, Check, Clock3, Inbox, LoaderCircle, MessageCircle, RefreshCw, Search, Send, ShieldAlert, Star, UserX } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useProfileMediaUrl } from "../lib/profile-media";
import { supabase } from "../lib/supabase";
import "./messages-page.css";

type Member = { id: string; username: string; display_name: string; avatar_url?: string | null };
type Message = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string; recipient_read_at: string | null };
type SavedMessage = { id: string; original_message_id: string | null; sender_id: string; sender_username: string; sender_display_name: string; body: string; original_created_at: string; saved_at: string };

function MessageAvatar({ member, className = "messages-avatar" }: { member: Member; className?: string }) {
  const url = useProfileMediaUrl(member.avatar_url);
  const [failed, setFailed] = useState(false);
  useEffect(() => { setFailed(false); }, [url]);
  return <span className={className}>
    {url && !failed
      ? <img src={url} alt="" onError={() => setFailed(true)} />
      : (member.display_name || member.username || "L").slice(0, 1).toUpperCase()}
  </span>;
}


const expiryLabel = (createdAt: string) => {
  const remaining = new Date(createdAt).getTime() + 30 * 86400000 - Date.now();
  if (remaining <= 0) return "Expires soon";
  const days = Math.ceil(remaining / 86400000);
  return days === 1 ? "Expires in less than a day" : `Expires in ${days} days`;
};

export default function MessagesPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [saved, setSaved] = useState<SavedMessage[]>([]);
  const [members, setMembers] = useState<Record<string, Member>>({});
  const [activeContact, setActiveContact] = useState<Member | null>(null);
  const [tab, setTab] = useState<"inbox" | "saved">("inbox");
  const [username, setUsername] = useState("");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [searching, setSearching] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user || !supabase) { setLoading(false); return; }
    setLoading(true); setError("");
    const [messageResult, savedResult] = await Promise.all([
      supabase.from("private_messages")
        .select("id,sender_id,recipient_id,body,created_at,recipient_read_at")
        .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
        .order("created_at", { ascending: false }).limit(300),
      supabase.from("private_saved_messages")
        .select("id,original_message_id,sender_id,sender_username,sender_display_name,body,original_created_at,saved_at")
        .eq("owner_id", user.id).order("saved_at", { ascending: false }).limit(300),
    ]);
    if (messageResult.error) setError(messageResult.error.message);
    else setMessages(messageResult.data ?? []);
    if (savedResult.error) setError(savedResult.error.message);
    else setSaved(savedResult.data ?? []);
    const ids = [...new Set((messageResult.data ?? []).flatMap((m: Message) => [m.sender_id, m.recipient_id]).filter((id: string) => id !== user.id))];
    if (ids.length) {
      const { data: profileRows, error: profileError } = await supabase.from("profiles")
        .select("id,username,display_name,avatar_url").in("id", ids);
      if (profileError) setError(profileError.message);
      else setMembers(Object.fromEntries((profileRows ?? []).map((p: Member) => [p.id, p])));
    } else setMembers({});
    setLoading(false);
  }, [user?.id]);

  useEffect(() => { void load(); }, [load]);

  const contacts = useMemo(() => {
    if (!user) return [];
    const latest = new Map<string, Message>();
    for (const message of messages) {
      const id = message.sender_id === user.id ? message.recipient_id : message.sender_id;
      const previous = latest.get(id);
      if (!previous || new Date(message.created_at) > new Date(previous.created_at)) latest.set(id, message);
    }
    return [...latest.entries()].map(([id, message]) => ({ member: members[id], message }))
      .filter((item) => item.member).sort((a, b) => new Date(b.message.created_at).getTime() - new Date(a.message.created_at).getTime());
  }, [messages, members, user?.id]);

  const thread = useMemo(() => activeContact && user
    ? messages.filter((m) => (m.sender_id === user.id && m.recipient_id === activeContact.id) || (m.sender_id === activeContact.id && m.recipient_id === user.id))
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    : [], [messages, activeContact?.id, user?.id]);

  useEffect(() => {
    if (!user || !supabase || !activeContact) return;
    const unread = thread.filter((m) => m.recipient_id === user.id && !m.recipient_read_at).map((m) => m.id);
    if (!unread.length) return;
    void supabase.from("private_messages").update({ recipient_read_at: new Date().toISOString() }).in("id", unread);
    setMessages((current) => current.map((m) => unread.includes(m.id) ? { ...m, recipient_read_at: new Date().toISOString() } : m));
  }, [activeContact?.id, thread.length, user?.id]);

  async function findMember(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user) return;
    const handle = username.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(handle)) { setError("Enter a valid @username (3–24 letters, numbers or underscores)."); return; }
    setSearching(true); setError(""); setNotice("");
    const { data, error: lookupError } = await supabase.from("profiles")
      .select("id,username,display_name,avatar_url").eq("username", handle).maybeSingle();
    if (lookupError) setError(lookupError.message);
    else if (!data) setError("We couldn't find that member. Check the username and try again.");
    else if (data.id === user.id) setError("You can't send a private message to yourself.");
    else {
      const { data: blocked } = await supabase.rpc("is_blocked_between", { user_a: user.id, user_b: data.id });
      if (blocked) setError("You can't start a conversation because one of you has blocked the other.");
      else { setMembers((current) => ({ ...current, [data.id]: data })); setActiveContact(data); setTab("inbox"); setUsername(""); }
    }
    setSearching(false);
  }

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !user || !supabase || !activeContact || sending) return;
    setSending(true); setError(""); setNotice("");
    const { error: sendError } = await supabase.from("private_messages").insert({
      sender_id: user.id, recipient_id: activeContact.id, body,
    });
    if (sendError) setError(sendError.message);
    else { setDraft(""); setNotice("Message sent."); await load(); }
    setSending(false);
  }

  async function saveMessage(message: Message) {
    if (!user || !supabase) return;
    const sender = message.sender_id === user.id ? null : members[message.sender_id];
    const currentMember = message.sender_id === user.id ? null : sender;
    const senderUsername = message.sender_id === user.id ? "you" : currentMember?.username ?? "member";
    const senderName = message.sender_id === user.id ? "You" : currentMember?.display_name ?? "LYKYOU";
    const { error: saveError } = await supabase.from("private_saved_messages").insert({
      owner_id: user.id, original_message_id: message.id, sender_id: message.sender_id,
      sender_username: senderUsername, sender_display_name: senderName,
      body: message.body, original_created_at: message.created_at,
    });
    if (saveError) setError(saveError.code === "23505" ? "You've already saved this message." : saveError.message);
    else { setNotice("Saved to your personal Saved Messages."); await load(); }
  }

  async function blockContact() {
    if (!user || !supabase || !activeContact) return;
    const confirmed = window.confirm(`Block @${activeContact.username}? They won't be able to message you, and you won't be able to message them.`);
    if (!confirmed) return;
    const { error: blockError } = await supabase.from("blocks").insert({ blocker_id: user.id, blocked_user_id: activeContact.id });
    if (blockError && blockError.code !== "23505") setError(blockError.message);
    else { setNotice(`@\u200b${activeContact.username} has been blocked.`); setActiveContact(null); await load(); }
  }

  async function unsave(id: string) {
    if (!supabase || !user) return;
    const { error: deleteError } = await supabase.from("private_saved_messages").delete().eq("id", id).eq("owner_id", user.id);
    if (deleteError) setError(deleteError.message); else { setSaved((current) => current.filter((m) => m.id !== id)); setNotice("Removed from Saved Messages."); }
  }

  if (!user) return <section className="messages-page"><div className="messages-empty"><MessageCircle size={30}/><h2>Private Messages</h2><p>Sign in to send private messages to other LYKYOUs.</p></div></section>;

  return <section className="messages-page">
    <header className="messages-heading"><div><span className="eyebrow">JUST BETWEEN YOU & YOUR PEOPLE</span><h1>Private Messages <span>✦</span></h1><p>Text-only conversations, away from the public feed.</p></div><button className="messages-refresh" onClick={() => void load()} disabled={loading}><RefreshCw size={15}/> Refresh</button></header>
    <div className="messages-retention"><Clock3 size={16}/><span>Messages automatically expire after 30 days. Save individual messages to keep your own private copy.</span></div>
    {notice && <p className="messages-notice" role="status">{notice}</p>}
    {error && <p className="messages-error" role="alert">{error}</p>}
    <div className="messages-tabs">
      <button className={tab === "inbox" ? "active" : ""} onClick={() => { setTab("inbox"); setActiveContact(null); }}><Inbox size={16}/> Inbox <span>{contacts.length}</span></button>
      <button className={tab === "saved" ? "active" : ""} onClick={() => { setTab("saved"); setActiveContact(null); }}><Star size={16}/> Saved Messages <span>{saved.length}</span></button>
    </div>
    {tab === "inbox" && <div className="messages-layout">
      <aside className={activeContact ? "messages-contact-list compact-hidden" : "messages-contact-list"}>
        <form className="messages-find" onSubmit={findMember}><label htmlFor="message-username">Start a conversation</label><div><span>@</span><input id="message-username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" maxLength={24}/><button type="submit" disabled={searching}>{searching ? <LoaderCircle size={16}/> : <Search size={16}/>}</button></div></form>
        <h3>Your conversations</h3>
        {loading ? <p className="messages-muted">Loading your inbox…</p> : contacts.length === 0 ? <p className="messages-muted">No conversations yet. Search for a member's @username to say hello.</p> : contacts.map(({ member, message }) => <button key={member.id} className={activeContact?.id === member.id ? "messages-contact active" : "messages-contact"} onClick={() => setActiveContact(member)}><MessageAvatar member={member}/><span className="messages-contact-copy"><strong>{member.display_name}</strong><small>@{member.username}</small><span>{message.body}</span></span><time>{new Date(message.created_at).toLocaleDateString()}</time></button>)}
      </aside>
      <div className={activeContact ? "messages-thread" : "messages-thread messages-thread-empty"}>
        {activeContact ? <>
          <header className="messages-thread-head"><button className="messages-back" onClick={() => setActiveContact(null)} aria-label="Back to conversations"><ArrowLeft size={17}/></button><MessageAvatar member={activeContact}/><div><strong>{activeContact.display_name}</strong><small>@{activeContact.username}</small></div><button className="messages-block" onClick={() => void blockContact()} title="Block this member"><UserX size={14}/> Block</button></header>
          <div className="messages-thread-body">
            {thread.length === 0 ? <div className="messages-empty-thread"><MessageCircle size={25}/><p>This is the beginning of your conversation. Say hello!</p></div> : thread.map((message) => <article key={message.id} className={message.sender_id === user.id ? "message-bubble mine" : "message-bubble theirs"}><p>{message.body}</p><footer><time>{new Date(message.created_at).toLocaleString()}</time><span>{expiryLabel(message.created_at)}</span>{message.sender_id === user.id && <span>{message.recipient_read_at ? "Seen" : "Sent"}</span>}<button onClick={() => void saveMessage(message)} title="Save a personal copy"><Bookmark size={13}/> Save</button></footer></article>)}
          </div>
          <form className="messages-compose" onSubmit={sendMessage}><textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={2000} rows={2} placeholder="Write a private message…" required/><div><small>{draft.length}/2000 · Text only · No attachments</small><button type="submit" disabled={sending || !draft.trim()}><Send size={15}/>{sending ? "Sending…" : "Send message"}</button></div></form>
        </> : <div className="messages-empty-thread"><MessageCircle size={30}/><h3>Your conversations live here</h3><p>Choose a conversation or find a LYKYOU by @username to send a message.</p></div>}
      </div>
    </div>}
    {tab === "saved" && <div className="messages-saved-list">{saved.length === 0 ? <div className="messages-empty-thread"><Star size={28}/><h3>No saved messages yet</h3><p>Save a message from any conversation. Only you can see your saved copy.</p></div> : saved.map((item) => <article className="messages-saved-card" key={item.id}><div><span>FROM {item.sender_display_name.toUpperCase()} · @{item.sender_username}</span><p>{item.body}</p><small>Original message · {new Date(item.original_created_at).toLocaleString()} · Saved {new Date(item.saved_at).toLocaleDateString()}</small></div><button onClick={() => void unsave(item.id)} title="Remove saved message"><Check size={14}/> Saved</button></article>)}</div>}
    <footer className="messages-safety"><ShieldAlert size={15}/><span>Keep personal information private. Use Block if you do not want further contact. If someone makes you uncomfortable, stop replying and contact the moderation team.</span></footer>
  </section>;
}
