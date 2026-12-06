import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { BookHeart, Bookmark, Check, ChevronRight, Clock3, Download, Globe2, Heart, Library, NotebookPen, Palette, Radio, Sparkles, X } from "lucide-react";
import "./my-space.css";

type Tab = "journal" | "collection" | "collectibles" | "streaming" | "time" | "themes";
type JournalEntry = { id: string; date: string; mood: string; text: string; visibility?: "private" | "friends" | "public" };
import { collectibles, collectibleOwners } from "../data/collectibles";
const collectionOptions = [
 { group:"Members & pairings", items:["WILLIAM","LEGO","NUT","HONG","TUI","OT5 (All 5 Members)","NutHong","WilliamLego","WilliamTui","TuiLego","NutLego","HongLego","HongTui","NutTui","WilliamNut","WilliamHong","Vocal Line (William & Tui)","Dance Line (Lego, Nut & Hong)","Rap Line (Hong & Tui)","WILLIAMEST (William × Est)"] },
 { group:"Songs & music releases", items:["MAY I?","UMM UMM","NO WORRIES","TRUST ME","SUGOI","LYKYOU","CHARM","FIRST SIGHT","DRIP","FOREGROUND","FEEL LIKE ME","NO WAY","IF ONLY","OH MY GOSH","ALWAYS BEEN","DUSK & DAWN — 1st Studio Album","DUSK & DAWN — Japanese Deluxe","REFLƎXION — 2nd Studio Album","HUI LAY HUI","TRICK OR TREAT","WHO SAYS — Unleashed Tour Version","CHARM — Unleashed Tour Version","YOU SHINE I CHOOSE","NOT AGAIN","Flashback — William Solo","Rich — Lego Solo","Tasty — Nut Solo","Let's Go — Hong Solo","Bloom — Tui Solo","All I Need","I Know You Want Me","Would You Mind?","Who Says (MARS)","Fly High","Destined — Tui","5CM — William","Love Echo — WilliamEst","Good Time — WilliamEst","Love Symptoms — WilliamEst OST","Red Flag — WilliamEst"] },
 { group:"Series & acting projects", items:["ThamePo: Heart That Skips a Beat","ThamePo — Thame (William)","ThamePo — Nano (Lego)","ThamePo — Jun (Nut)","ThamePo — Dylan (Hong)","ThamePo — Pepper (Tui)","Me and Thee — Rome & Mok","Peach and Me — Rome & Mok","You Maniac — Dean & Moth","NO WORRIES Short Film","Project Alpha","Favourite William acting project","Favourite Lego acting project","Favourite Nut acting project","Favourite Hong acting project","Favourite Tui acting project","Favourite WILLIAMEST project","Favourite character"] },
 { group:"Shows & online content", items:["Project Alpha","Alpha Lab","Alpha Roommate","Alpha X","Alpha Live Room","LYKN — DAY 1 to Debut","LYKN We Let You Play","I LYKYOU Documentary","LYKN Landing","LYKN Behind the Scenes","LYKN Event","LYKN Late Night Live","Project Alpha: New Clan","LYKN interviews","LYKN variety appearances","LYKN live broadcasts","LYKN challenge and game videos","WILLIAMEST joint interviews / content","Favourite funny clip","Favourite member interaction"] },
 { group:"Concerts, tours & event stages", items:["LYKN UNLEASHED CONCERT","LYKN DUSK & DAWN CONCERT","LYKN REFLEXION CONCERT","LYKN Unleashed Tour","LYKN Dusk & Dawn World Tour","Get Rising to Riser","OCTOPOP 2023","OCTOPOP 2024","Big Mountain Music Festival 13","Big Mountain Music Festival 14","Big Mountain Music Festival 15","Monster Music Festival 2024","Monster Music Festival 2025","Monster Music Festival 2026","GMMTV Starlympics 2023","GMMTV Starlympics 2024","GMMTV Starlympics 2025","GMMTV Starlympics 2026","GMMTV Musicon","Gotchapop","Super Fluid Fest","GMMTV Fanival","WilliamEst WE Magnetic Fancon","LOL Fan Fest 2025 — Lovemosphere","LOL Fan Fest 2026 — Heart Race","Favourite concert opening","Favourite encore","Favourite fan project at an event"] },
 { group:"Performances — specific stages & covers", items:["CHARM — with Joong & Pond","Love Shot — EXO Cover","Chk Chk Boom — Stray Kids Cover","God's Menu — Stray Kids Cover","Bohemian Rhapsody — William","Soda Pop — Monster Music Festival 2025","Abracadabra — with FELIZZ","ภาพสุดท้าย — with Jeff Satur","Who Says — MARS Band Live","Fly High — MARS Band Live","MAY I? — Debut Stage","ThunderboltsTH × LYKN Special Stage","Favourite dance practice","Favourite cover stage","Favourite vocal ad-lib","Favourite rap verse","Favourite choreography moment","Favourite stage outfit"] },
 { group:"Photoshoots, photobooks & collectibles", items:["LYKN Official Light Stick Ver. 1","LYKN Official Light Stick Ver. 2","LYKN Official Light Stick Ver. 3","TRANSFORM THE LYKN — Official Photobook","The Official Photobook of LYKN Dusk & Dawn Concert","ThamePo Official Novel / Boxset","DUSK & DAWN Physical Album","DUSK & DAWN Japanese Deluxe Edition","LYKN Unleashed Concert / Tour Merch","LYKN Dusk & Dawn Concert / World Tour Merch","LYKN Reflexion Concert Merch","GMMTV Starlympics Collector Card Sets","GMMTV Fanival Collector Card Sets","GMMTV Book Fair Collector Card Sets","Official Random Photocards","Official Mascot Plushies / Keychains","Magazine Covers & Fashion Editorials","Favourite William photoshoot","Favourite Lego photoshoot","Favourite Nut photoshoot","Favourite Hong photoshoot","Favourite Tui photoshoot","Favourite WILLIAMEST photoshoot","My Grail / Dream Collectible","Favourite Member Photocard"] },
 { group:"WILLIAMEST projects & content", items:["ThamePo — Thame & Po","Me and Thee — Rome & Mok","Peach and Me — Rome & Mok","You Maniac — Dean & Moth","Love Echo — Duet Single","Good Time — ThamePo OST Cover","Love Symptoms — You Maniac OST","Red Flag — Special Performance","WE MAGNETIC Fancon","LOL Fan Fest 2025 — Lovemosphere","LOL Fan Fest 2026 — Heart Race","WilliamEst Fan Meeting Tour","Echo: Resonance — Singapore","Lovestruck — Manila","You Maniac Opening Night","You Maniac Final EP Fan Meeting","WilliamEst Concert","Westie — Fandom Name","Wesley — Couple Mascot"] },
 { group:"Fandom memories — add your own story", items:["The day I became a LYKYOU","My first LYKN comeback","My first streaming party","My first fan project","A memorable fan event","A moment that made me proud","A memory with other LYKYOUs","A special WILLIAMEST moment"] }
];
const platforms = [
  { id: "youtube", name: "YouTube", region: "International", purpose: "Official music videos, performance videos and visual content", steps: ["Open LYKN's official channel or the official video link shared by the fanclub.", "Check the channel name and video title before playing.", "Watch normally and interact only if you genuinely want to.", "Use the platform normally; avoid bots, artificial looping or misleading traffic."], tip: "Use the official upload. Fan edits and re-uploads do not replace official views." },
  { id: "spotify", name: "Spotify", region: "International", purpose: "Official audio releases, albums and playlists", steps: ["Open the official LYKN artist page or the exact official track.", "Play the track through the normal Spotify app or web player.", "Save the track or album if you want it in your library.", "Follow the artist and use playlists naturally, without artificial repeat or bot activity."], tip: "Availability and chart eligibility can vary by country and chart." },
  { id: "apple", name: "Apple Music / iTunes", region: "International", purpose: "Streaming and eligible digital purchases", steps: ["Open the official artist page or release in your regional Apple storefront.", "Check the release title and artist credit.", "Stream through Apple Music, or purchase through iTunes where available.", "Check your regional store for availability and purchase rules."], tip: "Apple Music streaming and iTunes purchases are separate actions and may have different chart treatment." },
  { id: "ytmusic", name: "YouTube Music", region: "International", purpose: "Official audio and music discovery", steps: ["Open YouTube Music and search for the official LYKN artist or release.", "Choose the official track or album rather than an unofficial upload.", "Listen normally and save it if you want it in your library.", "Keep playback natural; do not use automated or artificial streaming."], tip: "A YouTube Music play and a YouTube music-video view are not necessarily counted the same way." },
  { id: "joox", name: "JOOX", region: "Thailand / selected markets", purpose: "Music streaming where LYKN's releases are available", steps: ["Open JOOX in a supported region.", "Search for LYKN or the exact official release.", "Confirm the artist and release details.", "Stream through the official app under the platform's normal rules."], tip: "Catalogue and feature availability vary by market and account." },
  { id: "linemusic", name: "LINE MUSIC", region: "Thailand / Japan / selected markets", purpose: "Music streaming and platform-specific campaigns", steps: ["Open LINE MUSIC in a supported region.", "Search for LYKN and select the official track or album.", "Check any campaign instructions and eligibility before participating.", "Use the service normally; never use scripts, bots or artificial playback."], tip: "Some campaigns are country-limited and may require a local account or payment method." },
  { id: "tiktok", name: "TikTok", region: "International", purpose: "Short-form discovery using official sounds", steps: ["Find the official LYKN sound in TikTok's sound library.", "Create or watch content voluntarily using the correct sound.", "Credit the artist where appropriate and follow campaign rules.", "Do not spam comments, fake engagement or automate activity."], tip: "Sound usage and video views are different from music-streaming counts." },
];
const zones = [
  ["Asia/Kolkata", "India · IST"], ["Asia/Bangkok", "Thailand · ICT"], ["Asia/Tokyo", "Japan · JST"],
  ["Asia/Seoul", "South Korea · KST"], ["Asia/Singapore", "Singapore · SGT"], ["Europe/London", "United Kingdom"],
  ["Europe/Paris", "Central Europe"], ["America/New_York", "US Eastern"], ["America/Los_Angeles", "US Pacific"],
  ["Australia/Sydney", "Australia · Sydney"],
];
const themes = [
  { id: "galaxy", name: "Galaxy Night", description: "The original deep-space look" },
  { id: "lavender", name: "Lavender Dream", description: "Soft violet and lilac accents" },
  { id: "mint", name: "Mint Orbit", description: "Cool teal and mint accents" },
  { id: "rose", name: "Rose Nebula", description: "Pink and warm rose accents" },
  { id: "daylight", name: "Daylight", description: "A brighter, softer reading mode" },
];
function readSaved(key: string) {
  try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch { return {}; }
}
function writeSaved(key: string, value: any) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Browser storage may be unavailable. */ }
}
export default function MySpacePage() {
  const { user } = useAuth();
  const storageKey = "lykyou-space-my-space-v1:" + (user?.id || "guest");
  const [loadedKey, setLoadedKey] = useState("");
  const [tab, setTab] = useState<Tab>(() => { const requested = new URLSearchParams(window.location.search).get("tab"); return ["journal","collection","collectibles","streaming","time","themes"].includes(requested || "") ? requested as Tab : "journal"; });
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [journalText, setJournalText] = useState("");
  const [journalVisibility, setJournalVisibility] = useState<"private" | "friends" | "public">("private");
  const [showcaseEnabled, setShowcaseEnabled] = useState(false);
  const [showcaseIntro, setShowcaseIntro] = useState("");
  const [showcaseMember, setShowcaseMember] = useState("OT5");
  const [showcaseFavourites, setShowcaseFavourites] = useState("");
  const [showcaseShowCollection, setShowcaseShowCollection] = useState(true);
  const [showcaseShowCollectibles, setShowcaseShowCollectibles] = useState(true);
  const [showcaseSaving, setShowcaseSaving] = useState(false);
  const [showcaseMessage, setShowcaseMessage] = useState("");
  const [mood, setMood] = useState("💜 Inspired");
  const [collection, setCollection] = useState<string[]>([]);
  const [searchFavourites, setSearchFavourites] = useState("");
  const [customCollectionItem, setCustomCollectionItem] = useState("");
  const [itemStatus, setItemStatus] = useState<Record<string, "have" | "dont_have" | "on_the_way" | "want">>({});
  const [activePlatform, setActivePlatform] = useState("youtube");
  const [zoneA, setZoneA] = useState("Asia/Kolkata");
  const [zoneB, setZoneB] = useState("Asia/Bangkok");
  const [clockTick, setClockTick] = useState(Date.now());
  const [theme, setTheme] = useState("galaxy");
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [installMessage, setInstallMessage] = useState("");
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [activeCollectibleMember, setActiveCollectibleMember] = useState<string>("GROUP");
  const [searchCollectibles, setSearchCollectibles] = useState("");
  const [, setCollectiblePhotos] = useState<Record<string, { id: string; url: string; uploader: string }[]>>({});
  useEffect(() => {
    const saved = readSaved(storageKey);
    setJournal(saved.journal || []);
    setCollection(saved.collection || []);
    setItemStatus(saved.itemStatus || {});
    setTheme(saved.theme || "galaxy");
    try { if (!localStorage.getItem("lykyou-space-tour-seen-v1:" + storageKey)) setTourStep(0); } catch { setTourStep(null); }
    setLoadedKey(storageKey);
    const syncInstallPrompt = () => setInstallPrompt((window as any).__lykyouInstallPrompt || null);
    syncInstallPrompt();
    const handleInstalled = () => { setInstallPrompt(null); setInstallMessage("LYKYOU Space has been installed on this device."); };
    window.addEventListener("lykyou-install-available", syncInstallPrompt);
    window.addEventListener("lykyou-installed", handleInstalled);
    return () => { window.removeEventListener("lykyou-install-available", syncInstallPrompt); window.removeEventListener("lykyou-installed", handleInstalled); };
  }, [storageKey]);
  useEffect(() => { if (loadedKey === storageKey) writeSaved(storageKey, { journal, collection, itemStatus, theme }); }, [storageKey, loadedKey, journal, collection, itemStatus, theme]);
  useEffect(() => { document.documentElement.dataset.spaceTheme = theme; document.body.dataset.spaceTheme = theme; }, [theme]);
  useEffect(() => {
    if (!user || !supabase || loadedKey !== storageKey) return;
    let active = true;
    (async () => {
      const { data: remoteRows, error } = await supabase.from("member_space_journal")
        .select("id,entry_date,mood,body,visibility").eq("user_id", user.id)
        .order("entry_date", { ascending: false });
      if (!active || error) return;
      if (remoteRows && remoteRows.length) {
        setJournal(remoteRows.map((row: any) => ({ id: row.id, date: row.entry_date, mood: row.mood, text: row.body, visibility: row.visibility })));
      } else {
        const legacy = readSaved(storageKey).journal || [];
        const payload = legacy.map((entry: any) => ({
          user_id: user.id, entry_date: entry.date || new Date().toISOString(),
          mood: entry.mood || "💜 Inspired", body: String(entry.text || "").slice(0, 3000), visibility: "private",
        })).filter((entry: any) => entry.body.trim());
        if (payload.length) {
          const { data: imported } = await supabase.from("member_space_journal").insert(payload).select("id,entry_date,mood,body,visibility");
          if (active && imported) setJournal(imported.map((row: any) => ({ id: row.id, date: row.entry_date, mood: row.mood, text: row.body, visibility: row.visibility })));
        }
      }
    })();
    return () => { active = false; };
  }, [user?.id, loadedKey, storageKey]);
  useEffect(() => {
    if (!user || !supabase) { setShowcaseEnabled(false); setShowcaseIntro(""); setShowcaseMember("OT5"); setShowcaseFavourites(""); return; }
    let active = true;
    (async () => {
      const { data } = await supabase.from("member_space_showcase").select("enabled,intro,featured_member,favourites,show_collection,show_collectibles,collection_items").eq("user_id", user.id).maybeSingle();
      if (!active) return;
      setShowcaseEnabled(Boolean(data?.enabled));
      setShowcaseIntro(data?.intro || "");
      setShowcaseMember(data?.featured_member || "OT5");
      setShowcaseFavourites((data?.favourites || []).join(", "));
      setShowcaseShowCollection(data?.show_collection ?? true);
      setShowcaseShowCollectibles(data?.show_collectibles ?? true);
      if (data?.collection_items?.length) setCollection(data.collection_items);
    })();
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    if (!supabase || !user) return;
    let active = true;
    (async () => {
      const [{ data: statusRows }, { data: imageRows }] = await Promise.all([
        supabase.from("collectible_member_status").select("collectible_id,status").eq("user_id", user.id),
        supabase.from("collectible_image_uploads").select("id,collectible_id,uploader_id,storage_path,status").in("collectible_id", collectibles.map(item => item.id)).order("created_at", { ascending: false }),
      ]);
      if (!active) return;
      if (statusRows) {
        const remote = Object.fromEntries(statusRows.map((row: any) => [row.collectible_id, row.status]));
        if (Object.keys(remote).length) setItemStatus(remote as any);
        else {
          const legacy = readSaved(storageKey).itemStatus || {};
          const rows = Object.entries(legacy).filter(([id, status]: any) => collectibles.some(item => item.id === id) && ["have","want","on_the_way","dont_have"].includes(status)).map(([collectible_id,status]: any) => ({ user_id: user.id, collectible_id, status: status === "want" ? "dont_have" : status }));
          if (rows.length) { await supabase.from("collectible_member_status").upsert(rows, { onConflict: "user_id,collectible_id" }); setItemStatus(Object.fromEntries(rows.map((row:any)=>[row.collectible_id,row.status])) as any); }
        }
      }
      const approved = (imageRows || []).filter((row: any) => row.status === "approved");
      const uploaderIds = [...new Set(approved.map((row: any) => row.uploader_id))];
      const { data: profiles } = uploaderIds.length ? await supabase.from("profiles").select("id,username,display_name").in("id", uploaderIds) : { data: [] as any[] };
      const profileNames = Object.fromEntries((profiles || []).map((profile: any) => [profile.id, profile.display_name || profile.username || "LYKYOU"]));
      const grouped: Record<string, { id: string; url: string; uploader: string }[]> = {};
      for (const row of approved) {
        const { data: signed } = await supabase.storage.from("collectible-photos").createSignedUrl(row.storage_path, 3600);
        if (signed?.signedUrl) (grouped[row.collectible_id] ||= []).push({ id: row.id, url: signed.signedUrl, uploader: profileNames[row.uploader_id] || "LYKYOU" });
      }
      if (active) setCollectiblePhotos(grouped);
    })();
    return () => { active = false; };
  }, [user?.id]);
  useEffect(() => {
    document.documentElement.dataset.spaceTheme = theme;
    return () => { document.documentElement.dataset.spaceTheme = "galaxy"; };
  }, [theme]);
  useEffect(() => { const timer = window.setInterval(() => setClockTick(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const platform = platforms.find((item) => item.id === activePlatform) || platforms[0];
  const addJournal = async (event: FormEvent) => {
    event.preventDefault();
    if (!journalText.trim()) return;
    const entry = { date: new Date().toISOString(), mood, text: journalText.trim(), visibility: journalVisibility };
    if (user && supabase) {
      const { data, error } = await supabase.from("member_space_journal")
        .insert({ user_id: user.id, entry_date: entry.date, mood: entry.mood, body: entry.text, visibility: entry.visibility })
        .select("id,entry_date,mood,body,visibility").single();
      if (error) { setShowcaseMessage("Journal entry could not be synced: " + error.message); return; }
      setJournal((current) => [{ id: data.id, date: data.entry_date, mood: data.mood, text: data.body, visibility: data.visibility }, ...current]);
    } else {
      setJournal((current) => [{ id: String(Date.now()), ...entry }, ...current]);
    }
    setJournalText("");
  };
  const saveShowcase = async () => {
    if (!user || !supabase) return;
    setShowcaseSaving(true); setShowcaseMessage("");
    const favourites = showcaseFavourites.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 10);
    const { error } = await supabase.from("member_space_showcase").upsert({
      user_id: user.id, enabled: showcaseEnabled, intro: showcaseIntro.trim(),
      featured_member: showcaseMember, favourites, show_favourites: true,
      show_collection: showcaseShowCollection, show_collectibles: showcaseShowCollectibles,
      collection_items: collection.slice(0, 60),
      owned_collectible_items: showcaseShowCollectibles ? collectibles.filter(item => itemStatus[item.id] === "have").map(item => item.release + " — " + item.variant + " (" + item.format + ")").slice(0, 60) : [],
      updated_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    setShowcaseMessage(error ? "Showcase could not be saved: " + error.message : "Your public showcase has been updated.");
    setShowcaseSaving(false);
  };
  const updateJournalVisibility = async (entry: JournalEntry, visibility: "private" | "friends" | "public") => {
    if (user && supabase) {
      const { error } = await supabase.from("member_space_journal").update({ visibility }).eq("id", entry.id).eq("user_id", user.id);
      if (error) { setShowcaseMessage("Journal privacy could not be updated: " + error.message); return; }
    }
    setJournal((current) => current.map((item) => item.id === entry.id ? { ...item, visibility } : item));
  };
  const deleteJournalEntry = async (entry: JournalEntry) => {
    if (user && supabase) {
      const { error } = await supabase.from("member_space_journal").delete().eq("id", entry.id).eq("user_id", user.id);
      if (error) { setShowcaseMessage("Journal entry could not be deleted: " + error.message); return; }
    }
    setJournal((current) => current.filter((item) => item.id !== entry.id));
  };
  const completeTour = () => { try { localStorage.setItem("lykyou-space-tour-seen-v1:" + storageKey, "yes"); } catch { /* Tour can still be dismissed without storage. */ } setTourStep(null); };
  const timeFor = (zone: string) => new Intl.DateTimeFormat("en-IN", { timeZone: zone, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }).format(new Date(clockTick));
  const beginInstall = async () => {
    if (!installPrompt) { setInstallMessage("If your browser supports installation, open its menu and choose “Install app” or “Add to Home screen”."); return; }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallMessage(choice?.outcome === "accepted" ? "Installation started." : "You can install LYKYOU Space later from your browser menu.");
    setInstallPrompt(null);
  };
  const tour = [
    { title: "Welcome to your corner", text: "This is your personal space. Your journal and theme are saved on this device; your collectible statuses are saved to your account." },
    { title: "Keep your fandom memories", text: "Write private journal entries and build a personal collection of the LYKN moments you love." },
    { title: "Track your collectibles", text: "Use the ready-made catalogue to mark items Have, Don't have or On the way." },
    { title: "Make Space yours", text: "Explore streaming guides, compare time zones, choose a theme and install the Space on your phone." },
  ];
  return <div className="my-space-page">
    <header className="my-space-hero my-space-identity-hero"><div className="my-space-identity-copy"><span className="eyebrow">YOUR FAN IDENTITY</span><h1>My LYKYOU <em>Space</em></h1><p>Your personal corner of the LYKN universe. Show the things that make your fandom yours—your bias, favourite music, eras, memories and collectibles.</p><div className="my-space-local-note"><Sparkles size={14}/> Your personal fandom corner</div></div><div className="my-space-identity-photo"><img src="/images/homepage-hero.webp" alt="LYKN group" /></div></header>
    <section className="my-space-panel my-space-showcase-editor">
      <div className="my-space-section-heading"><div><span className="eyebrow">YOUR PUBLIC PROFILE</span><h2>My LYKYOU Space showcase</h2><p>Choose what other LYKYOUs can see. Your journal stays separate and private unless you share an individual entry.</p></div><span className="my-space-count">{showcaseEnabled ? "Visible on profile" : "Hidden"}</span></div>
      <label className="my-space-showcase-toggle"><input type="checkbox" checked={showcaseEnabled} onChange={(e) => setShowcaseEnabled(e.target.checked)}/> Show my fandom showcase on my public profile</label>
      <label>Showcase introduction<textarea rows={2} maxLength={500} value={showcaseIntro} onChange={(e) => setShowcaseIntro(e.target.value)} placeholder="A little about your LYKN journey, fandom interests or what you love sharing…"/></label>
      <div className="my-space-showcase-toggle-list"><label className="my-space-showcase-toggle"><input type="checkbox" checked={showcaseShowCollection} onChange={(e) => setShowcaseShowCollection(e.target.checked)}/> Show my saved LYKN collection</label><label className="my-space-showcase-toggle"><input type="checkbox" checked={showcaseShowCollectibles} onChange={(e) => setShowcaseShowCollectibles(e.target.checked)}/> Show collectibles marked “Have”</label></div><div className="my-space-showcase-fields"><label>Featured member<select value={showcaseMember} onChange={(e) => setShowcaseMember(e.target.value)}><option value="OT5">OT5</option><option>WILLIAM</option><option>LEGO</option><option>NUT</option><option>HONG</option><option>TUI</option></select></label><label>Favourite things (comma-separated)<input value={showcaseFavourites} onChange={(e) => setShowcaseFavourites(e.target.value)} maxLength={500} placeholder="Favourite stage, series, song, era…"/></label></div>
      <button className="button-primary" onClick={() => void saveShowcase()} disabled={showcaseSaving}>{showcaseSaving ? "Saving…" : "Save public showcase"}</button>
      {showcaseMessage && <p className="auth-message">{showcaseMessage}</p>}
    </section>
    <nav className="my-space-tabs" aria-label="My LYKYOU Space sections">
      {([["journal","Journal",NotebookPen],["collection","Favourites",Heart],["collectibles","Collectibles",Library],["streaming","Streaming guides",Radio],["time","Time zones",Globe2],["themes","Theme studio",Palette]] as const).map(([key,label,Icon]) => <button key={key} className={tab===key?"active":""} onClick={()=>setTab(key)}><Icon size={16}/>{label}</button>)}
    </nav>
    {tab==="journal" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">PRIVATE TO YOU</span><h2>Fandom journal</h2><p>Save the little moments you want to remember. These entries are not posted to the community.</p></div><span className="my-space-count">{journal.length} {journal.length===1?"entry":"entries"}</span></div>
      <form className="journal-compose" onSubmit={addJournal}><label>What's your fandom mood today?<select value={mood} onChange={e=>setMood(e.target.value)}><option>💜 Inspired</option><option>✨ Excited</option><option>🥹 Emotional</option><option>🎧 In my music era</option><option>🌙 Nostalgic</option><option>🫶 Grateful</option></select></label><label>Your entry<textarea rows={4} maxLength={3000} value={journalText} onChange={e=>setJournalText(e.target.value)} placeholder="A LYKN moment, a concert memory, a song you discovered, something that made you smile…"/></label><label>Who can see this entry?<select value={journalVisibility} onChange={e=>setJournalVisibility(e.target.value as any)}><option value="private">Only me (private)</option><option value="friends">My friends</option><option value="public">Everyone (public)</option></select></label><button className="button-primary" type="submit" disabled={!journalText.trim()}>Save journal entry <Bookmark size={15}/></button></form>
      <div className="journal-list">{journal.length===0?<div className="my-space-empty"><NotebookPen size={28}/><strong>Your journal starts here.</strong><span>Save a memory whenever you feel like it.</span></div>:journal.map(entry=><article className="journal-entry" key={entry.id}><div><span>{entry.mood}</span><time>{new Date(entry.date).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</time></div><p>{entry.text}</p><label className="journal-visibility-control">Visibility <select value={entry.visibility || "private"} onChange={e=>void updateJournalVisibility(entry,e.target.value as any)}><option value="private">Only me</option><option value="friends">Friends</option><option value="public">Everyone</option></select></label><button className="my-space-remove" onClick={()=>void deleteJournalEntry(entry)}>Delete entry</button></article>)}</div>
    </section>}
    {tab==="collection" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">YOUR PERSONAL FAVOURITES</span><h2>My favourites</h2><p>Build your own LYKN fan profile by choosing members, pairings, songs, series, shows, performances, events, photoshoots and WILLIAMEST moments. Select as many as you like.</p></div><span className="my-space-count">{collection.length} saved</span></div>
      <div className="collectible-toolbar favourites-toolbar"><input aria-label="Search favourite options" value={searchFavourites} onChange={e=>setSearchFavourites(e.target.value)} placeholder="Search members, songs, series, stages…"/><span>{collectionOptions.reduce((n,g)=>n+g.items.filter(item=>item.toLowerCase().includes(searchFavourites.toLowerCase())).length,0)} options</span></div>
      {collectionOptions.map(group=>{const items=group.items.filter(item=>item.toLowerCase().includes(searchFavourites.toLowerCase()));return items.length?<div className="my-collection-group" key={group.group}><h3>{group.group}</h3><div className="my-collection-chips">{items.map(item=><button key={item} className={collection.includes(item)?"selected":""} aria-pressed={collection.includes(item)} onClick={()=>setCollection(v=>v.includes(item)?v.filter(x=>x!==item):[...v,item])}>{collection.includes(item)?<Check size={14}/>:<Heart size={14}/>} {item}</button>)}</div></div>:null})}
      {searchFavourites && !collectionOptions.some(group=>group.items.some(item=>item.toLowerCase().includes(searchFavourites.toLowerCase()))) && <div className="my-space-empty">No matching favourites. Try another search or add your own pick below.</div> }
      <div className="my-collection-group"><h3>Your own picks</h3><p>Add a favourite that's not listed above.</p><form className="my-collection-custom" onSubmit={e=>{e.preventDefault();const value=customCollectionItem.trim();if(value&&!collection.includes(value))setCollection(v=>[...v,value]);setCustomCollectionItem("");}}><input value={customCollectionItem} onChange={e=>setCustomCollectionItem(e.target.value)} maxLength={80} placeholder="Add your own favourite…"/><button type="submit" disabled={!customCollectionItem.trim()}>Add to collection</button></form>{collection.filter(item=>!collectionOptions.some(group=>group.items.includes(item))).length>0&&<div className="my-collection-chips">{collection.filter(item=>!collectionOptions.some(group=>group.items.includes(item))).map(item=><button key={item} className="selected" onClick={()=>setCollection(v=>v.filter(x=>x!==item))}><Check size={14}/>{item}<X size={12}/></button>)}</div>}</div>
    </section>}
    {tab==="collectibles" && <section className="my-space-panel">
       <div className="my-space-section-heading"><div><span className="eyebrow">YOUR MERCH SHELF</span><h2>Collectibles</h2><p>Browse the itemized catalogue by group, member or WILLIAMEST. Mark each item as Have, Want, On the way or Don't have.</p></div><span className="my-space-count">{collectibles.length} listed items</span></div>
       <div className="collectible-member-tabs"><button className={activeCollectibleMember==="ALL"?"active":""} onClick={()=>setActiveCollectibleMember("ALL")}>ALL ITEMS</button>{collectibleOwners.map(owner=><button key={owner} className={activeCollectibleMember===owner?"active":""} onClick={()=>setActiveCollectibleMember(owner)}>{owner}</button>)}</div>
       <div className="collectible-toolbar"><input value={searchCollectibles} onChange={e=>setSearchCollectibles(e.target.value)} placeholder="Search releases, variants or formats…"/><span>{collectibles.filter(item=>(activeCollectibleMember==="ALL" || item.owner===activeCollectibleMember) && (item.release+" "+item.variant+" "+item.format).toLowerCase().includes(searchCollectibles.toLowerCase())).length} items</span></div>
       <div className="collectible-status-legend"><span><i className="status-have"/> Have</span><span><i className="status-want"/> Want</span><span><i className="status-way"/> On the way</span><span>Don't have</span></div>
       <div className="collectible-grid">{collectibles.filter(item=>(activeCollectibleMember==="ALL" || item.owner===activeCollectibleMember) && (item.release+" "+item.variant+" "+item.format).toLowerCase().includes(searchCollectibles.toLowerCase())).map(item=><article className="collectible-card" key={item.id}><div className="collectible-art"><span>✦</span><small>{item.year} · {item.owner}</small><strong>{item.format}</strong></div><div className="collectible-copy"><span className="collectible-item-type">{item.release}</span><h3>{item.variant}</h3><div className="collectible-status-buttons">{([["have","Have"],["want","Want"],["on_the_way","On the way"],["dont_have","Don't have"]] as const).map(([status,label])=><button key={status} className={itemStatus[item.id]===status?"selected "+status:""} onClick={()=>setItemStatus(current=>({...current,[item.id]:current[item.id]===status?undefined as any:status}))}>{label}</button>)}</div></div></article>)}</div>
       <p className="my-space-footnote">Group products appear only under GROUP. Solo items stay with their member; WILLIAMEST and Wesley have separate sections.</p>
     </section>}
    {tab==="streaming" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">INTERNATIONAL + THAILAND</span><h2>Streaming guide centre</h2><p>Choose a platform for a focused guide. Availability and chart rules can differ by region.</p></div><span className="my-space-count">7 platform guides</span></div>
      <div className="streaming-platform-layout"><div className="streaming-platform-list">{platforms.map(item=><button key={item.id} className={activePlatform===item.id?"active":""} onClick={()=>setActivePlatform(item.id)}><span>{item.name}</span><small>{item.region}</small><ChevronRight size={15}/></button>)}</div><article className="streaming-guide-detail"><span className="eyebrow">{platform.region.toUpperCase()}</span><h3>{platform.name}</h3><p>{platform.purpose}</p><ol>{platform.steps.map((step,index)=><li key={step}><span>{index+1}</span>{step}</li>)}</ol><div className="streaming-guide-tip"><Sparkles size={16}/><span>{platform.tip}</span></div><small>Use official platform pages and current fanclub campaign posts for release-specific links. This guide does not promise chart results.</small></article></div>
    </section>}
    {tab==="time" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">PLAN TOGETHER, ANYWHERE</span><h2>Time zone converter</h2><p>Compare the same live time across India, Thailand and other LYKYOU locations.</p></div><span className="my-space-count"><Clock3 size={15}/> Live clock</span></div><div className="timezone-grid"><label>First location<select value={zoneA} onChange={e=>setZoneA(e.target.value)}>{zones.map(([zone,label])=><option value={zone} key={zone}>{label}</option>)}</select><strong>{timeFor(zoneA)}</strong><small>{zoneA}</small></label><button className="timezone-swap" onClick={()=>{setZoneA(zoneB);setZoneB(zoneA);}} aria-label="Swap time zones">⇄</button><label>Second location<select value={zoneB} onChange={e=>setZoneB(e.target.value)}>{zones.map(([zone,label])=><option value={zone} key={zone}>{label}</option>)}</select><strong>{timeFor(zoneB)}</strong><small>{zoneB}</small></label></div><p className="my-space-footnote">Both clocks show the same moment, adjusted for each location's time zone and daylight-saving rules.</p></section>}
    {tab==="themes" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">MAKE IT FEEL LIKE YOUR SPACE</span><h2>Theme studio</h2><p>Choose an accent mood for your Space. Your choice is saved on this device.</p></div><span className="my-space-count"><Palette size={15}/> {themes.find(x=>x.id===theme)?.name}</span></div><div className="theme-choice-grid">{themes.map(item=><button key={item.id} className={"theme-choice theme-"+item.id+(theme===item.id?" active":"")} onClick={()=>setTheme(item.id)}><span className="theme-preview"><i/><i/><i/></span><strong>{item.name}</strong><small>{item.description}</small>{theme===item.id&&<span className="theme-selected"><Check size={13}/> Selected</span>}</button>)}</div><div className="pwa-install-card"><div><span className="eyebrow">TAKE YOUR SPACE WITH YOU</span><h3>Install LYKYOU Space</h3><p>Add the Space to your phone's home screen for an app-like experience. Installation depends on your browser and device.</p></div><button className="button-primary" onClick={()=>void beginInstall()}><Download size={15}/> Install Space</button></div>{installMessage&&<p className="install-message">{installMessage}</p>}</section>}
    {tourStep!==null&&<div className="my-space-tour-backdrop"><section className="my-space-tour" role="dialog" aria-modal="true" aria-label="LYKYOU Space quick tour"><button className="tour-close" onClick={completeTour} aria-label="Close tour"><X size={18}/></button><span className="eyebrow">QUICK TOUR · {tourStep+1} OF {tour.length}</span><div className="tour-spark"><Sparkles size={25}/></div><h2>{tour[tourStep].title}</h2><p>{tour[tourStep].text}</p><div className="tour-progress">{tour.map((_,i)=><i key={i} className={i<=tourStep?"done":""}/>)}</div><div><button className="button-quiet" onClick={completeTour}>Skip tour</button><button className="button-primary" onClick={()=>tourStep===tour.length-1?completeTour():setTourStep(v=>(v??0)+1)}>{tourStep===tour.length-1?"Let's go":"Next"} <ChevronRight size={15}/></button></div></section></div>}
  </div>;
}
