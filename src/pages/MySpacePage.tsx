import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "../lib/auth";
import { BookHeart, Bookmark, Check, ChevronRight, Clock3, Download, Globe2, Heart, Library, NotebookPen, Palette, Radio, Sparkles, X } from "lucide-react";
import "./my-space.css";

type Tab = "journal" | "collection" | "collectibles" | "streaming" | "time" | "themes";
type JournalEntry = { id: string; date: string; mood: string; text: string };
type Collectible = { id: string; title: string; category: string; era: string; note: string; source: string; sourceUrl: string; verification: string; images?: string[] };
const officialShop = "https://shop.gmm-tv.com/";
const collectibles: Collectible[] = [
  { id:"lykn-lightstick-v3", title:"LYKN Official Light Stick V.3", category:"Official group merchandise", era:"LYKN official merchandise", note:"Official group light stick. Track the light stick itself; check the official product page for included accessories.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"dusk-dawn-mini-photo-set", title:"LYKN DUSK & DAWN WORLD TOUR MINI PHOTO SET", category:"Dusk & Dawn World Tour", era:"World tour merchandise", note:"Official set includes six 4×6-inch postcards, six standard photocards, two photo strips, five Polaroid-style photocards and one photo film. The gallery shows the actual set and sample card designs.", source:"GMMTV SHOP product page", sourceUrl:"https://www.gmm-tv.com/shop/lykn-mini-photoset-lykn-dusk-dawn-concert-th", verification:"Official product page and product images", images:["https://www.gmm-tv.com/shop/image/cache/catalog/product/13-postcard/A103-lykn-mini-photoset-lykn-dusk-dawn-concert-th/LDDC-ACCE-0004_1-540x540.jpg","https://www.gmm-tv.com/shop/image/cache/catalog/product/13-postcard/A103-lykn-mini-photoset-lykn-dusk-dawn-concert-th/LDDC-ACCE-0004_4-540x540.jpg","https://www.gmm-tv.com/shop/image/cache/catalog/product/13-postcard/A103-lykn-mini-photoset-lykn-dusk-dawn-concert-th/LDDC-ACCE-0004_7-540x540.jpg"] },
  { id:"dusk-dawn-metal-keychain", title:"LYKN METAL KEYCHAIN", category:"Dusk & Dawn World Tour", era:"World tour merchandise", note:"Official LYKN metal keychain listed by GMMTV SHOP.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"dusk-dawn-tshirt", title:"LYKN DUSK & DAWN WORLD TOUR OFFICIAL T-SHIRT", category:"Dusk & Dawn World Tour", era:"World tour merchandise", note:"Official tour T-shirt listed by GMMTV SHOP. Check the original listing for size and design variants.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"dusk-dawn-random-card", title:"LYKN DUSK & DAWN CONCERT COLLECTIBLE RANDOM CARD", category:"Dusk & Dawn World Tour", era:"Concert merchandise", note:"Official random-card pack. The official listing describes 10 random cards per pack from 48 possible designs, including 6 secret cards. The image shows the sealed pack, not all possible card pulls.", source:"GMMTV SHOP product page", sourceUrl:"https://www.gmm-tv.com/shop/lykn-collectible-random-card-lykn-dusk-dawn-concert-th", verification:"Official product page and packaging image", images:["https://www.gmm-tv.com/shop/image/cache/catalog/product/17-photocard/A99025-lykn-collectible-random-card-lykn-dusk-dawn-concert-th/LDDC-ACCE-0001_3-540x540.jpg"] },
  { id:"reflexion-transparent-photo", title:"LYKN REFLEXION CONCERT TRANSPARENT PHOTO SET", category:"REFLEXION Concert", era:"Concert merchandise", note:"Official transparent photo set listed by GMMTV SHOP.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"reflexion-card-holder", title:"LYKYOU CARD HOLDER WITH PHOTOCARD | LYKN REFLEXION CONCERT", category:"REFLEXION Concert", era:"Concert merchandise", note:"Official LYKYOU card holder supplied with a LYKN group photocard. The product photo shows the actual holder and included sample card.", source:"GMMTV SHOP product page", sourceUrl:"https://www.gmm-tv.com/shop/lykyou-card-holder-with-lykn-photocard-th", verification:"Official product page and product image", images:["https://www.gmm-tv.com/shop/image/cache/catalog/product/11-accessories/A0149-lykyou-card-holder-with-lykn-photocard-th/SHOP_CardHolder_BookfairOct-20-540x540.jpg"] },
  { id:"reflexion-rubber-phone-strap", title:"LYKYOU RUBBER PHONE STRAP", category:"REFLEXION Concert", era:"Concert merchandise", note:"Official LYKYOU rubber phone strap listed alongside LYKN REFLEXION Concert goods.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"reflexion-tshirt", title:"LYKN REFLEXION CONCERT OFFICIAL T-SHIRT", category:"REFLEXION Concert", era:"Concert merchandise", note:"Official LYKN concert T-shirt listed by GMMTV SHOP.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"reflexion-dvd", title:"DVD BOXSET LYKN REFLEXION CONCERT", category:"REFLEXION Concert", era:"Concert archive / boxset", note:"Official concert DVD boxset. The boxset is a separate collectible from the concert's random cards and merchandise.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"lykyou-doll-single", title:"LYKYOU RANDOM DOLL KEYCHAIN | SINGLE BOX", category:"LYKYOU character merchandise", era:"Official character goods", note:"Single blind-box LYKYOU doll keychain. The image shows the official plush design; random box contents may vary.", source:"GMMTV SHOP product page", sourceUrl:"https://shop.gmm-tv.com/product/lykyou-doll-keychain-th", verification:"Official product page and product image", images:["https://shop.gmm-tv.com/api/og-image?url=https%3A%2F%2Fcdn.gmm-tv.com%2Fproduct%2FLKCO-ACCE-0006.jpg"] },
  { id:"lykyou-doll-whole", title:"LYKYOU RANDOM DOLL KEYCHAIN | WHOLE SET", category:"REFLEXION Concert", era:"LYKYOU character goods", note:"Whole-set version of the LYKYOU random doll keychains. Keep separate from the single-box entry.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"lykyou-wild-reflection-doll", title:"LYKYOU WILD REFLECTION DOLL KEYCHAIN", category:"REFLEXION Concert", era:"LYKYOU character goods", note:"Named LYKYOU doll keychain release listed by GMMTV SHOP.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"lykyou-huggables", title:"LYKYOU HUGGABLES PLUSH", category:"REFLEXION Concert", era:"LYKYOU character goods", note:"Special official merchandise from LYKN REFLEXION CONCERT. GMMTV SHOP announced a preorder for this plush.", source:"GMMTV SHOP preorder announcement", sourceUrl:"https://www.gmm-tv.com/home/", verification:"Official shop announcement" },
  { id:"lykyou-journey-bag", title:"LYKYOU JOURNEY BAG", category:"REFLEXION Concert", era:"LYKYOU character goods", note:"Special official merchandise from LYKN REFLEXION CONCERT. GMMTV SHOP announced a preorder for this bag.", source:"GMMTV SHOP preorder announcement", sourceUrl:"https://www.gmm-tv.com/home/", verification:"Official shop announcement" },
  { id:"lykyou-newsboy-cap", title:"LYKYOU NEWSBOY CAP", category:"REFLEXION Concert", era:"LYKYOU character goods", note:"Special official merchandise from LYKN REFLEXION CONCERT. GMMTV SHOP announced a preorder for this cap.", source:"GMMTV SHOP preorder announcement", sourceUrl:"https://www.gmm-tv.com/home/", verification:"Official shop announcement" },
  { id:"oh-my-gosh-photo-set", title:"OH MY GOSH PHOTO SET | LYKN", category:"Music release merchandise", era:"OH MY GOSH era", note:"LYKN photo set promoted for preorder through GMMTV SHOP. This is a photo set, not an album photocards template.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop link reported by LYKN fanclub; product page should be rechecked" },
  { id:"reflexion-signed-poster", title:"LYKN REFLEXION CONCERT OFFICIAL SIGNED POSTER", category:"REFLEXION Concert", era:"Concert ticket benefit", note:"A signed official poster was announced as a limited concert ticket benefit for eligible ticket holders. It was not a regular open-shop product; availability depended on the event benefit conditions.", source:"LYKN REFLEXION CONCERT benefit notice", sourceUrl:"https://advancepurchase.gmm-tv.com/event/lykn-reflexion-concert", verification:"Official event benefit page; poster benefit reported in event notice" },
  { id:"lykyou-pop-star-card-holder", title:"LYKYOU POP STAR CARD HOLDER", category:"GMMTV pop-up / event merchandise", era:"LYKYOU character goods", note:"Reported as a GMMTV official merchandise item at a LYKN-related pop-up/event. Retained as an event item; confirm the exact edition and contents against the original packaging.", source:"GMMTV official merchandise event coverage", sourceUrl:"https://popupstore.gmm-tv.com/", verification:"Event listing; edition details need confirmation" }
];
const collectionOptions = [
  { group: "Members", items: ["WILLIAM", "LEGO", "NUT", "HONG", "TUI", "OT5"] },
  { group: "Music & eras", items: ["MAY I? era", "NO WORRIES era", "FIRST SIGHT era", "DUSK & DAWN era", "REFLEXION era"] },
  { group: "Fandom moments", items: ["First LYKN song I loved", "Favourite live stage", "Favourite music video", "Favourite variety moment", "A special fan memory"] },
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
  const [mood, setMood] = useState("💜 Inspired");
  const [collection, setCollection] = useState<string[]>([]);
  const [itemStatus, setItemStatus] = useState<Record<string, "have" | "want" | "on_the_way">>({});
  const [activePlatform, setActivePlatform] = useState("youtube");
  const [zoneA, setZoneA] = useState("Asia/Kolkata");
  const [zoneB, setZoneB] = useState("Asia/Bangkok");
  const [clockTick, setClockTick] = useState(Date.now());
  const [theme, setTheme] = useState("galaxy");
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [installMessage, setInstallMessage] = useState("");
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [searchCollectibles, setSearchCollectibles] = useState("");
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
  useEffect(() => {
    document.documentElement.dataset.spaceTheme = theme;
    return () => { document.documentElement.dataset.spaceTheme = "galaxy"; };
  }, [theme]);
  useEffect(() => { const timer = window.setInterval(() => setClockTick(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const platform = platforms.find((item) => item.id === activePlatform) || platforms[0];
  const filteredCollectibles = useMemo(() => collectibles.filter((item) => (item.title + " " + item.category + " " + item.era).toLowerCase().includes(searchCollectibles.toLowerCase())), [searchCollectibles]);
  const haveCount = Object.values(itemStatus).filter((value) => value === "have").length;
  const wantCount = Object.values(itemStatus).filter((value) => value === "want").length;
  const addJournal = (event: FormEvent) => {
    event.preventDefault();
    if (!journalText.trim()) return;
    setJournal((current) => [{ id: String(Date.now()), date: new Date().toISOString(), mood, text: journalText.trim() }, ...current]);
    setJournalText("");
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
    { title: "Welcome to your corner", text: "This is your personal space. Your journal, favourites and collection tracker stay on this device." },
    { title: "Keep your fandom memories", text: "Write private journal entries and build a personal collection of the LYKN moments you love." },
    { title: "Track your collectibles", text: "Use the ready-made catalogue to mark items Have, Don't have or On the way." },
    { title: "Make Space yours", text: "Explore streaming guides, compare time zones, choose a theme and install the Space on your phone." },
  ];
  return <div className="my-space-page">
    <header className="my-space-hero"><div><span className="eyebrow">YOUR PERSONAL CORNER</span><h1>My LYKYOU <em>Space</em></h1><p>A little place for your memories, favourites, collections and fandom routines.</p><div className="my-space-local-note"><Sparkles size={14}/> Saved on this device only · No Supabase Storage used</div></div><div className="my-space-hero-art"><BookHeart size={54}/><span>✦ YOUR CORNER ✦</span></div></header>
    <nav className="my-space-tabs" aria-label="My LYKYOU Space sections">
      {([["journal","Journal",NotebookPen],["collection","My collection",Heart],["collectibles","Collectibles",Library],["streaming","Streaming guides",Radio],["time","Time zones",Globe2],["themes","Theme studio",Palette]] as const).map(([key,label,Icon]) => <button key={key} className={tab===key?"active":""} onClick={()=>setTab(key)}><Icon size={16}/>{label}</button>)}
    </nav>
    {tab==="journal" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">PRIVATE TO YOU</span><h2>Fandom journal</h2><p>Save the little moments you want to remember. These entries are not posted to the community.</p></div><span className="my-space-count">{journal.length} {journal.length===1?"entry":"entries"}</span></div>
      <form className="journal-compose" onSubmit={addJournal}><label>What's your fandom mood today?<select value={mood} onChange={e=>setMood(e.target.value)}><option>💜 Inspired</option><option>✨ Excited</option><option>🥹 Emotional</option><option>🎧 In my music era</option><option>🌙 Nostalgic</option><option>🫶 Grateful</option></select></label><label>Your entry<textarea rows={4} maxLength={3000} value={journalText} onChange={e=>setJournalText(e.target.value)} placeholder="A LYKN moment, a concert memory, a song you discovered, something that made you smile…"/></label><button className="button-primary" type="submit" disabled={!journalText.trim()}>Save journal entry <Bookmark size={15}/></button></form>
      <div className="journal-list">{journal.length===0?<div className="my-space-empty"><NotebookPen size={28}/><strong>Your journal starts here.</strong><span>Save a memory whenever you feel like it.</span></div>:journal.map(entry=><article className="journal-entry" key={entry.id}><div><span>{entry.mood}</span><time>{new Date(entry.date).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</time></div><p>{entry.text}</p><button className="my-space-remove" onClick={()=>setJournal(v=>v.filter(item=>item.id!==entry.id))}>Delete entry</button></article>)}</div>
    </section>}
    {tab==="collection" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">YOUR PERSONAL FAVOURITES</span><h2>My LYKN collection</h2><p>Tap the things that belong in your personal fandom collection. No typing needed.</p></div><span className="my-space-count">{collection.length} saved</span></div>
      {collectionOptions.map(group=><div className="my-collection-group" key={group.group}><h3>{group.group}</h3><div className="my-collection-chips">{group.items.map(item=><button key={item} className={collection.includes(item)?"selected":""} onClick={()=>setCollection(v=>v.includes(item)?v.filter(x=>x!==item):[...v,item])}>{collection.includes(item)?<Check size={14}/>:<Heart size={14}/>} {item}</button>)}</div></div>)}
    </section>}
    {tab==="collectibles" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">YOUR MERCH SHELF</span><h2>LYKN Collection Catalogue</h2><p>A growing catalogue of real LYKN merchandise from official releases, tours, concerts, GMMTV shop drops and event benefits. Mark the exact items you own or are waiting for.</p></div><span className="my-space-count">{haveCount} have · {wantCount} wanted</span></div>
      <div className="collectible-status-legend"><span><i className="status-have"/> Have</span><span><i className="status-want"/> Don't have</span><span><i className="status-way"/> On the way</span></div>
      <div className="collectible-toolbar"><input value={searchCollectibles} onChange={e=>setSearchCollectibles(e.target.value)} placeholder="Search LYKN merchandise…"/><span>{filteredCollectibles.length} catalogue items</span></div>
      <div className="collectible-grid">{filteredCollectibles.map(item=><article className="collectible-card" key={item.id}><div className="collectible-art"><span>✦</span><small>{item.category}</small><strong>{item.title}</strong><em>{item.era}</em></div>{item.images?.length ? <div className="collectible-image-gallery">{item.images.map((src,index)=><a href={item.sourceUrl} target="_blank" rel="noreferrer" key={src}><img src={src} alt={`${item.title} product view ${index+1}`} loading="lazy" onError={e=>{e.currentTarget.style.display="none";const fallback=e.currentTarget.nextElementSibling as HTMLElement|null;if(fallback)fallback.style.display="grid";}}/><span className="collectible-image-fallback">Product photo unavailable here<br/><strong>View official listing ↗</strong></span></a>)}</div> : <div className="collectible-no-image">Official product image not yet verified</div>}<div className="collectible-copy"><p>{item.note}</p><div className="collectible-source"><span>{item.verification}</span><a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.source} ↗</a></div><div className="collectible-status-buttons">{([["have","Have"],["want","Don't have"],["on_the_way","On the way"]] as const).map(([value,label])=><button key={value} className={itemStatus[item.id]===value?"selected "+value:""} onClick={()=>setItemStatus(v=>({...v,[item.id]:v[item.id]===value?undefined:value} as any))}>{itemStatus[item.id]===value&&<Check size={12}/>} {label}</button>)}</div></div></article>)}</div>
      <p className="my-space-footnote">Catalogue policy: only named LYKN products or event items with a documented LYKN connection belong here. GMMTV-wide merchandise is not automatically LYKN merchandise. Random-card designs, poster editions, album inclusions and event benefits will be listed separately only when the exact contents can be verified. Product availability changes; this is a collection tracker, not a live stock feed.</p>
    </section>}
    {tab==="streaming" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">INTERNATIONAL + THAILAND</span><h2>Streaming guide centre</h2><p>Choose a platform for a focused guide. Availability and chart rules can differ by region.</p></div><span className="my-space-count">7 platform guides</span></div>
      <div className="streaming-platform-layout"><div className="streaming-platform-list">{platforms.map(item=><button key={item.id} className={activePlatform===item.id?"active":""} onClick={()=>setActivePlatform(item.id)}><span>{item.name}</span><small>{item.region}</small><ChevronRight size={15}/></button>)}</div><article className="streaming-guide-detail"><span className="eyebrow">{platform.region.toUpperCase()}</span><h3>{platform.name}</h3><p>{platform.purpose}</p><ol>{platform.steps.map((step,index)=><li key={step}><span>{index+1}</span>{step}</li>)}</ol><div className="streaming-guide-tip"><Sparkles size={16}/><span>{platform.tip}</span></div><small>Use official platform pages and current fanclub campaign posts for release-specific links. This guide does not promise chart results.</small></article></div>
    </section>}
    {tab==="time" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">PLAN TOGETHER, ANYWHERE</span><h2>Time zone converter</h2><p>Compare the same live time across India, Thailand and other LYKYOU locations.</p></div><span className="my-space-count"><Clock3 size={15}/> Live clock</span></div><div className="timezone-grid"><label>First location<select value={zoneA} onChange={e=>setZoneA(e.target.value)}>{zones.map(([zone,label])=><option value={zone} key={zone}>{label}</option>)}</select><strong>{timeFor(zoneA)}</strong><small>{zoneA}</small></label><button className="timezone-swap" onClick={()=>{setZoneA(zoneB);setZoneB(zoneA);}} aria-label="Swap time zones">⇄</button><label>Second location<select value={zoneB} onChange={e=>setZoneB(e.target.value)}>{zones.map(([zone,label])=><option value={zone} key={zone}>{label}</option>)}</select><strong>{timeFor(zoneB)}</strong><small>{zoneB}</small></label></div><p className="my-space-footnote">Both clocks show the same moment, adjusted for each location's time zone and daylight-saving rules.</p></section>}
    {tab==="themes" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">MAKE IT FEEL LIKE YOUR SPACE</span><h2>Theme studio</h2><p>Choose an accent mood for your Space. Your choice is saved on this device.</p></div><span className="my-space-count"><Palette size={15}/> {themes.find(x=>x.id===theme)?.name}</span></div><div className="theme-choice-grid">{themes.map(item=><button key={item.id} className={"theme-choice theme-"+item.id+(theme===item.id?" active":"")} onClick={()=>setTheme(item.id)}><span className="theme-preview"><i/><i/><i/></span><strong>{item.name}</strong><small>{item.description}</small>{theme===item.id&&<span className="theme-selected"><Check size={13}/> Selected</span>}</button>)}</div><div className="pwa-install-card"><div><span className="eyebrow">TAKE YOUR SPACE WITH YOU</span><h3>Install LYKYOU Space</h3><p>Add the Space to your phone's home screen for an app-like experience. Installation depends on your browser and device.</p></div><button className="button-primary" onClick={()=>void beginInstall()}><Download size={15}/> Install Space</button></div>{installMessage&&<p className="install-message">{installMessage}</p>}</section>}
    {tourStep!==null&&<div className="my-space-tour-backdrop"><section className="my-space-tour" role="dialog" aria-modal="true" aria-label="LYKYOU Space quick tour"><button className="tour-close" onClick={completeTour} aria-label="Close tour"><X size={18}/></button><span className="eyebrow">QUICK TOUR · {tourStep+1} OF {tour.length}</span><div className="tour-spark"><Sparkles size={25}/></div><h2>{tour[tourStep].title}</h2><p>{tour[tourStep].text}</p><div className="tour-progress">{tour.map((_,i)=><i key={i} className={i<=tourStep?"done":""}/>)}</div><div><button className="button-quiet" onClick={completeTour}>Skip tour</button><button className="button-primary" onClick={()=>tourStep===tour.length-1?completeTour():setTourStep(v=>(v??0)+1)}>{tourStep===tour.length-1?"Let's go":"Next"} <ChevronRight size={15}/></button></div></section></div>}
  </div>;
}
