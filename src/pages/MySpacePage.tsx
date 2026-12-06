import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "../lib/auth";
import { supabase } from "../lib/supabase";
import { BookHeart, Bookmark, Check, ChevronRight, Clock3, Download, Globe2, Heart, ImagePlus, Library, NotebookPen, Palette, Radio, Sparkles, X } from "lucide-react";
import "./my-space.css";

type Tab = "journal" | "collection" | "collectibles" | "streaming" | "time" | "themes";
type JournalEntry = { id: string; date: string; mood: string; text: string; visibility?: "private" | "friends" | "public" };
type Collectible = { id: string; title: string; category: string; era: string; note: string; source: string; sourceUrl: string; verification: string; images?: string[]; member?: string };
const officialShop = "https://shop.gmm-tv.com/";
const collectibles: Collectible[] = [
  // Individual Songkran 2025 photocards. A = water-splash design; B = flower design.
  { id:"songkran-2025-lego-a", member:"LEGO", title:"SONGKRAN 2025 — LEGO A", category:"Photocard", era:"SONGKRAN 2025", note:"Version A · water-splash design. Collector listing identifies this member/version combination.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/gmmtv-songkran-pcs-lykn-w-o-william", verification:"Collector variant listing; design description stated by seller" },
  { id:"songkran-2025-nut-a", member:"NUT", title:"SONGKRAN 2025 — NUT A", category:"Photocard", era:"SONGKRAN 2025", note:"Version A · water-splash design. Collector listing identifies this member/version combination.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/gmmtv-songkran-pcs-lykn-w-o-william", verification:"Collector variant listing; design description stated by seller" },
  { id:"songkran-2025-hong-a", member:"HONG", title:"SONGKRAN 2025 — HONG A", category:"Photocard", era:"SONGKRAN 2025", note:"Version A · water-splash design. Collector listing identifies this member/version combination.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/gmmtv-songkran-pcs-lykn-w-o-william", verification:"Collector variant listing; design description stated by seller" },
  { id:"songkran-2025-hong-b", member:"HONG", title:"SONGKRAN 2025 — HONG B", category:"Photocard", era:"SONGKRAN 2025", note:"Version B · flower design. Collector listing identifies this member/version combination.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/gmmtv-songkran-pcs-lykn-w-o-william", verification:"Collector variant listing; design description stated by seller" },
  { id:"songkran-2025-tui-a", member:"TUI", title:"SONGKRAN 2025 — TUI A", category:"Photocard", era:"SONGKRAN 2025", note:"Version A · water-splash design. Collector listing identifies this member/version combination.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/gmmtv-songkran-pcs-lykn-w-o-william", verification:"Collector variant listing; design description stated by seller" },
  { id:"songkran-2025-tui-b", member:"TUI", title:"SONGKRAN 2025 — TUI B", category:"Photocard", era:"SONGKRAN 2025", note:"Version B · flower design. Collector listing identifies this member/version combination.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/gmmtv-songkran-pcs-lykn-w-o-william", verification:"Collector variant listing; design description stated by seller" },
  // Individual Starlympics 2025 photocards. Only variants explicitly listed by the collector source are included.
  { id:"starlympics-2025-lego-a", member:"LEGO", title:"STARLYMPICS 2025 — LEGO A", category:"Photocard", era:"STARLYMPICS 2025", note:"Version A. Listed as an individual LYKN Starlympics 2025 photocard.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/lykn-without-william-starlympics-2025-photocards", verification:"Collector variant listing" },
  { id:"starlympics-2025-lego-b", member:"LEGO", title:"STARLYMPICS 2025 — LEGO B", category:"Photocard", era:"STARLYMPICS 2025", note:"Version B. Listed as an individual LYKN Starlympics 2025 photocard.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/lykn-without-william-starlympics-2025-photocards", verification:"Collector variant listing" },
  { id:"starlympics-2025-nut-a", member:"NUT", title:"STARLYMPICS 2025 — NUT A", category:"Photocard", era:"STARLYMPICS 2025", note:"Version A. Listed as an individual LYKN Starlympics 2025 photocard.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/lykn-without-william-starlympics-2025-photocards", verification:"Collector variant listing" },
  { id:"starlympics-2025-nut-b", member:"NUT", title:"STARLYMPICS 2025 — NUT B", category:"Photocard", era:"STARLYMPICS 2025", note:"Version B. Listed as an individual LYKN Starlympics 2025 photocard.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/lykn-without-william-starlympics-2025-photocards", verification:"Collector variant listing" },
  { id:"starlympics-2025-hong-a", member:"HONG", title:"STARLYMPICS 2025 — HONG A", category:"Photocard", era:"STARLYMPICS 2025", note:"Version A. Listed as an individual LYKN Starlympics 2025 photocard.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/lykn-without-william-starlympics-2025-photocards", verification:"Collector variant listing" },
  { id:"starlympics-2025-tui-a", member:"TUI", title:"STARLYMPICS 2025 — TUI A", category:"Photocard", era:"STARLYMPICS 2025", note:"Version A. Listed as an individual LYKN Starlympics 2025 photocard.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/lykn-without-william-starlympics-2025-photocards", verification:"Collector variant listing" },
  { id:"starlympics-2025-tui-b", member:"TUI", title:"STARLYMPICS 2025 — TUI B", category:"Photocard", era:"STARLYMPICS 2025", note:"Version B. Listed as an individual LYKN Starlympics 2025 photocard.", source:"We L BL and More collector listing", sourceUrl:"https://welblandmore.com/products/lykn-without-william-starlympics-2025-photocards", verification:"Collector variant listing" },
  { id:"lykn-lightstick-v3", title:"LYKN Official Light Stick V.3", category:"Official group merchandise", era:"LYKN official merchandise", note:"Official group light stick. Track the light stick itself; check the official product page for included accessories.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"dusk-dawn-mini-photo-set", title:"LYKN DUSK & DAWN WORLD TOUR MINI PHOTO SET", category:"Dusk & Dawn World Tour", era:"World tour merchandise", note:"Official set includes six 4×6-inch postcards, six standard photocards, two photo strips, five Polaroid-style photocards and one photo film. The gallery shows the actual set and sample card designs.", source:"GMMTV SHOP product page", sourceUrl:"https://www.gmm-tv.com/shop/lykn-mini-photoset-lykn-dusk-dawn-concert-th", verification:"Official product page and product images", images:["https://www.gmm-tv.com/shop/image/cache/catalog/product/13-postcard/A103-lykn-mini-photoset-lykn-dusk-dawn-concert-th/LDDC-ACCE-0004_1-540x540.jpg","https://www.gmm-tv.com/shop/image/cache/catalog/product/13-postcard/A103-lykn-mini-photoset-lykn-dusk-dawn-concert-th/LDDC-ACCE-0004_4-540x540.jpg","https://www.gmm-tv.com/shop/image/cache/catalog/product/13-postcard/A103-lykn-mini-photoset-lykn-dusk-dawn-concert-th/LDDC-ACCE-0004_7-540x540.jpg"] },
  { id:"dusk-dawn-metal-keychain", title:"LYKN METAL KEYCHAIN", category:"Dusk & Dawn World Tour", era:"World tour merchandise", note:"Official LYKN metal keychain listed by GMMTV SHOP.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"dusk-dawn-tshirt", title:"LYKN DUSK & DAWN WORLD TOUR OFFICIAL T-SHIRT", category:"Dusk & Dawn World Tour", era:"World tour merchandise", note:"Official tour T-shirt listed by GMMTV SHOP. Check the original listing for size and design variants.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official shop listing" },
  { id:"dusk-dawn-random-card", title:"LYKN DUSK & DAWN CONCERT COLLECTIBLE RANDOM CARD", category:"Dusk & Dawn World Tour", era:"Concert merchandise", note:"Official random-card pack. The official listing describes 10 random cards per pack from 48 possible designs, including 6 secret cards. The image shows the sealed pack, not all possible card pulls.", source:"GMMTV SHOP product page", sourceUrl:"https://www.gmm-tv.com/shop/lykn-collectible-random-card-lykn-dusk-dawn-concert-th", verification:"Official product page and packaging image", images:["https://www.gmm-tv.com/shop/image/cache/catalog/product/17-photocard/A99025-lykn-collectible-random-card-lykn-dusk-dawn-concert-th/LDDC-ACCE-0001_3-540x540.jpg"] },
  { id:"reflexion-random-card", title:"LYKN REFLEXION CONCERT COLLECTIBLE RANDOM CARD", category:"REFLEXION Concert photocards", era:"Concert merchandise", note:"Official LYKN REFLEXION Concert random collectible card product. Individual card designs and variants will be added separately when verified from clear product references or member-contributed photos.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official GMMTV SHOP listing; individual card designs not yet verified" },
  { id:"hotshot-exclusive-photocard-set", title:"LYKN HOTSHOT SERIES EXCLUSIVE PHOTOCARD SET", category:"Series merchandise", era:"HOTSHOT series", note:"Official LYKN-related exclusive photocard set associated with the HOTSHOT series. Individual card designs are not yet documented in the catalogue.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official GMMTV SHOP listing; individual card designs not yet verified" },
  { id:"williamest-you-maniac-on-scene-cards", member:"WILLIAMEST", title:"WILLIAMEST | YOU MANIAC COLLECTIBLE CARD SET (ON-SCENE EDITION)", category:"WILLIAMEST pair photocards", era:"YOU MANIAC series", note:"Official WILLIAMEST on-scene collectible card set for YOU MANIAC. This is a separate pair-related release; individual card designs and any William-only variants should be added as separate entries only after the supplied photo reference is examined.", source:"GMMTV SHOP", sourceUrl:officialShop, verification:"Official GMMTV SHOP listing; individual card designs not yet verified" },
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
  ,{ id:"dusk-dawn-postcard-william", member:"WILLIAM", title:"Individual member postcard — WILLIAM", category:"Individual member postcard", era:"Dusk & Dawn The First Album", note:"Individual WILLIAM postcard listed as an inclusion in the Dusk & Dawn first album boxset. Tracked separately from the full album and group postcards. Individual artwork image not yet verified.", source:"eThaiCD product contents", sourceUrl:"https://www.ethaicd.com/show.php?pid=97612", verification:"Retailer contents listing; individual image not verified" },
  { id:"dusk-dawn-postcard-lego", member:"LEGO", title:"Individual member postcard — LEGO", category:"Individual member postcard", era:"Dusk & Dawn The First Album", note:"Individual LEGO postcard listed as an inclusion in the Dusk & Dawn first album boxset. Tracked separately from the full album and group postcards. Individual artwork image not yet verified.", source:"eThaiCD product contents", sourceUrl:"https://www.ethaicd.com/show.php?pid=97612", verification:"Retailer contents listing; individual image not verified" },
  { id:"dusk-dawn-postcard-nut", member:"NUT", title:"Individual member postcard — NUT", category:"Individual member postcard", era:"Dusk & Dawn The First Album", note:"Individual NUT postcard listed as an inclusion in the Dusk & Dawn first album boxset. Tracked separately from the full album and group postcards. Individual artwork image not yet verified.", source:"eThaiCD product contents", sourceUrl:"https://www.ethaicd.com/show.php?pid=97612", verification:"Retailer contents listing; individual image not verified" },
  { id:"dusk-dawn-postcard-hong", member:"HONG", title:"Individual member postcard — HONG", category:"Individual member postcard", era:"Dusk & Dawn The First Album", note:"Individual HONG postcard listed as an inclusion in the Dusk & Dawn first album boxset. Tracked separately from the full album and group postcards. Individual artwork image not yet verified.", source:"eThaiCD product contents", sourceUrl:"https://www.ethaicd.com/show.php?pid=97612", verification:"Retailer contents listing; individual image not verified" },
  { id:"dusk-dawn-postcard-tui", member:"TUI", title:"Individual member postcard — TUI", category:"Individual member postcard", era:"Dusk & Dawn The First Album", note:"Individual TUI postcard listed as an inclusion in the Dusk & Dawn first album boxset. Tracked separately from the full album and group postcards. Individual artwork image not yet verified.", source:"eThaiCD product contents", sourceUrl:"https://www.ethaicd.com/show.php?pid=97612", verification:"Retailer contents listing; individual image not verified" }
];
const collectionOptions = [
  { group: "Members & pairings", items: ["WILLIAM", "LEGO", "NUT", "HONG", "TUI", "OT5 / All five", "WILLIAMEST (William × Est)"] },
  { group: "Music & releases", items: ["MAY I? era", "NO WORRIES era", "FIRST SIGHT era", "DUSK & DAWN era", "REFLEXION era", "Favourite LYKN song", "Favourite B-side", "Favourite album / release", "Favourite lyrics", "Favourite music video"] },
  { group: "Concerts & live events", items: ["UNLEASHED CONCERT", "DUSK & DAWN CONCERT", "DUSK & DAWN WORLD TOUR", "REFLEXION CONCERT", "RISER CONCERT: THE FIRST RISE", "GMMTV events", "Fan meeting / special stage", "First LYKN live event"] },
  { group: "Performances", items: ["Favourite live performance", "Favourite dance performance", "Favourite vocal moment", "Favourite rap moment", "Favourite choreography", "Favourite stage outfit", "Favourite encore moment", "Favourite cover performance"] },
  { group: "Series & acting projects", items: ["Favourite LYKN series", "Favourite WILLIAM series", "Favourite LEGO series", "Favourite NUT series", "Favourite HONG series", "Favourite TUI series", "Favourite WILLIAMEST series", "Favourite character"] },
  { group: "Shows & online content", items: ["Favourite variety show", "Favourite interview", "Favourite behind-the-scenes", "Favourite vlog", "Favourite live broadcast", "Favourite challenge / game", "Favourite funny moment", "Favourite interaction"] },
  { group: "Photos & collectibles", items: ["Favourite group photoshoot", "Favourite member photoshoot", "Favourite WILLIAMEST photoshoot", "Favourite photocard design", "Favourite postcard / photo", "Favourite concert merchandise", "Favourite official merch", "Dream collectible"] },
  { group: "Fandom memories", items: ["The day I became a LYKYOU", "My first LYKN comeback", "My first streaming party", "My first fan project", "A memorable fan event", "A moment that made me proud", "A memory with other LYKYOUs", "A special WILLIAMEST moment"] },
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
  const [searchCollectibles, setSearchCollectibles] = useState("");
  const [activeCollectibleMember, setActiveCollectibleMember] = useState("ALL");
  const [collectiblePhotos, setCollectiblePhotos] = useState<Record<string, { id: string; url: string; uploader: string }[]>>({});
  const [collectiblePhotoBusy, setCollectiblePhotoBusy] = useState<string | null>(null);
  const [collectiblePhotoMessage, setCollectiblePhotoMessage] = useState("");
  const [collectiblePhotoRefresh, setCollectiblePhotoRefresh] = useState(0);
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
  }, [user?.id, collectiblePhotoRefresh]);
  useEffect(() => {
    document.documentElement.dataset.spaceTheme = theme;
    return () => { document.documentElement.dataset.spaceTheme = "galaxy"; };
  }, [theme]);
  useEffect(() => { const timer = window.setInterval(() => setClockTick(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  const platform = platforms.find((item) => item.id === activePlatform) || platforms[0];
  const filteredCollectibles = useMemo(() => collectibles.filter((item) => (activeCollectibleMember === "ALL" ? true : activeCollectibleMember === "GROUP" ? !item.member : item.member === activeCollectibleMember) && (item.title + " " + item.category + " " + item.era + " " + (item.member || "")).toLowerCase().includes(searchCollectibles.toLowerCase())), [searchCollectibles, activeCollectibleMember]);
  const haveCount = Object.values(itemStatus).filter((value) => value === "have").length;
  const wantCount = Object.values(itemStatus).filter((value) => value === "want").length;
  const setCollectibleStatus = async (itemId: string, status: "have" | "dont_have" | "on_the_way" | "want") => {
    const next = itemStatus[itemId] === status ? undefined : status;
    setItemStatus(current => { const updated = { ...current }; if (next) updated[itemId] = next; else delete updated[itemId]; return updated; });
    if (!supabase || !user) return;
    if (next) {
      const { error } = await supabase.from("collectible_member_status").upsert({ user_id: user.id, collectible_id: itemId, status: next, updated_at: new Date().toISOString() }, { onConflict: "user_id,collectible_id" });
      if (error) setCollectiblePhotoMessage("Could not save your collection status: " + error.message);
    } else {
      const { error } = await supabase.from("collectible_member_status").delete().eq("user_id", user.id).eq("collectible_id", itemId);
      if (error) setCollectiblePhotoMessage("Could not clear your collection status: " + error.message);
    }
  };
  const uploadCollectiblePhoto = async (itemId: string, file?: File) => {
    if (!file || !supabase || !user) { setCollectiblePhotoMessage("Please sign in to contribute a catalogue photo."); return; }
    if (!file.type.startsWith("image/")) { setCollectiblePhotoMessage("Choose a JPG, PNG or WebP image."); return; }
    setCollectiblePhotoBusy(itemId); setCollectiblePhotoMessage("");
    try {
      let uploadFile = file;
      if (typeof createImageBitmap === "function") {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Image could not be prepared.");
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Image compression failed.")), "image/webp", 0.82));
        uploadFile = new File([blob], "collectible.webp", { type: "image/webp" });
      }
      if (uploadFile.size > 2 * 1024 * 1024) throw new Error("This image is still over 2 MB. Please choose a smaller image.");
      const path = "submissions/" + user.id + "/" + crypto.randomUUID() + ".webp";
      const { error: uploadError } = await supabase.storage.from("collectible-photos").upload(path, uploadFile, { contentType: uploadFile.type, upsert: false });
      if (uploadError) throw uploadError;
      const { error: rowError } = await supabase.from("collectible_image_uploads").insert({ collectible_id: itemId, uploader_id: user.id, storage_path: path, status: "pending" });
      if (rowError) { await supabase.storage.from("collectible-photos").remove([path]); throw rowError; }
      setCollectiblePhotoMessage("Photo submitted. It will appear for everyone after a moderator approves it.");
      setCollectiblePhotoRefresh(value => value + 1);
    } catch (error: any) {
      setCollectiblePhotoMessage(error?.message || "Photo upload failed. Please try again.");
    } finally { setCollectiblePhotoBusy(null); }
  };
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
      owned_collectible_items: showcaseShowCollectibles ? collectibles.filter(item => itemStatus[item.id] === "have").map(item => item.title).slice(0, 60) : [],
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
    <header className="my-space-hero"><div><span className="eyebrow">YOUR PERSONAL CORNER</span><h1>My LYKYOU <em>Space</em></h1><p>A little place for your memories, favourites, collections and fandom routines.</p><div className="my-space-local-note"><Sparkles size={14}/> Your personal fandom corner</div></div><div className="my-space-hero-art"><BookHeart size={54}/><span>✦ YOUR CORNER ✦</span></div></header>
    <section className="my-space-panel my-space-showcase-editor">
      <div className="my-space-section-heading"><div><span className="eyebrow">YOUR PUBLIC PROFILE</span><h2>My LYKYOU Space showcase</h2><p>Choose what other LYKYOUs can see. Your journal stays separate and private unless you share an individual entry.</p></div><span className="my-space-count">{showcaseEnabled ? "Visible on profile" : "Hidden"}</span></div>
      <label className="my-space-showcase-toggle"><input type="checkbox" checked={showcaseEnabled} onChange={(e) => setShowcaseEnabled(e.target.checked)}/> Show my fandom showcase on my public profile</label>
      <label>Showcase introduction<textarea rows={2} maxLength={500} value={showcaseIntro} onChange={(e) => setShowcaseIntro(e.target.value)} placeholder="A little about your LYKN journey, fandom interests or what you love sharing…"/></label>
      <div className="my-space-showcase-toggle-list"><label className="my-space-showcase-toggle"><input type="checkbox" checked={showcaseShowCollection} onChange={(e) => setShowcaseShowCollection(e.target.checked)}/> Show my saved LYKN collection</label><label className="my-space-showcase-toggle"><input type="checkbox" checked={showcaseShowCollectibles} onChange={(e) => setShowcaseShowCollectibles(e.target.checked)}/> Show collectibles marked “Have”</label></div><div className="my-space-showcase-fields"><label>Featured member<select value={showcaseMember} onChange={(e) => setShowcaseMember(e.target.value)}><option value="OT5">OT5</option><option>WILLIAM</option><option>LEGO</option><option>NUT</option><option>HONG</option><option>TUI</option></select></label><label>Favourite things (comma-separated)<input value={showcaseFavourites} onChange={(e) => setShowcaseFavourites(e.target.value)} maxLength={500} placeholder="Favourite stage, series, song, era…"/></label></div>
      <button className="button-primary" onClick={() => void saveShowcase()} disabled={showcaseSaving}>{showcaseSaving ? "Saving…" : "Save public showcase"}</button>
      {showcaseMessage && <p className="auth-message">{showcaseMessage}</p>}
    </section>
    <nav className="my-space-tabs" aria-label="My LYKYOU Space sections">
      {([["journal","Journal",NotebookPen],["collection","My collection",Heart],["collectibles","Collectibles",Library],["streaming","Streaming guides",Radio],["time","Time zones",Globe2],["themes","Theme studio",Palette]] as const).map(([key,label,Icon]) => <button key={key} className={tab===key?"active":""} onClick={()=>setTab(key)}><Icon size={16}/>{label}</button>)}
    </nav>
    {tab==="journal" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">PRIVATE TO YOU</span><h2>Fandom journal</h2><p>Save the little moments you want to remember. These entries are not posted to the community.</p></div><span className="my-space-count">{journal.length} {journal.length===1?"entry":"entries"}</span></div>
      <form className="journal-compose" onSubmit={addJournal}><label>What's your fandom mood today?<select value={mood} onChange={e=>setMood(e.target.value)}><option>💜 Inspired</option><option>✨ Excited</option><option>🥹 Emotional</option><option>🎧 In my music era</option><option>🌙 Nostalgic</option><option>🫶 Grateful</option></select></label><label>Your entry<textarea rows={4} maxLength={3000} value={journalText} onChange={e=>setJournalText(e.target.value)} placeholder="A LYKN moment, a concert memory, a song you discovered, something that made you smile…"/></label><label>Who can see this entry?<select value={journalVisibility} onChange={e=>setJournalVisibility(e.target.value as any)}><option value="private">Only me (private)</option><option value="friends">My friends</option><option value="public">Everyone (public)</option></select></label><button className="button-primary" type="submit" disabled={!journalText.trim()}>Save journal entry <Bookmark size={15}/></button></form>
      <div className="journal-list">{journal.length===0?<div className="my-space-empty"><NotebookPen size={28}/><strong>Your journal starts here.</strong><span>Save a memory whenever you feel like it.</span></div>:journal.map(entry=><article className="journal-entry" key={entry.id}><div><span>{entry.mood}</span><time>{new Date(entry.date).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})}</time></div><p>{entry.text}</p><label className="journal-visibility-control">Visibility <select value={entry.visibility || "private"} onChange={e=>void updateJournalVisibility(entry,e.target.value as any)}><option value="private">Only me</option><option value="friends">Friends</option><option value="public">Everyone</option></select></label><button className="my-space-remove" onClick={()=>void deleteJournalEntry(entry)}>Delete entry</button></article>)}</div>
    </section>}
    {tab==="collection" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">YOUR PERSONAL FAVOURITES</span><h2>My LYKN collection</h2><p>Save the members, music, performances, series, events, photos and fandom memories that matter to you. Pick as many as you like.</p></div><span className="my-space-count">{collection.length} saved</span></div>
      {collectionOptions.map(group=><div className="my-collection-group" key={group.group}><h3>{group.group}</h3><div className="my-collection-chips">{group.items.map(item=><button key={item} className={collection.includes(item)?"selected":""} onClick={()=>setCollection(v=>v.includes(item)?v.filter(x=>x!==item):[...v,item])}>{collection.includes(item)?<Check size={14}/>:<Heart size={14}/>} {item}</button>)}</div></div>)}
      <div className="my-collection-group"><h3>Your own picks</h3><p>Add a favourite that's not listed above.</p><form className="my-collection-custom" onSubmit={e=>{e.preventDefault();const value=customCollectionItem.trim();if(value&&!collection.includes(value))setCollection(v=>[...v,value]);setCustomCollectionItem("");}}><input value={customCollectionItem} onChange={e=>setCustomCollectionItem(e.target.value)} maxLength={80} placeholder="Add your own favourite…"/><button type="submit" disabled={!customCollectionItem.trim()}>Add to collection</button></form>{collection.filter(item=>!collectionOptions.some(group=>group.items.includes(item))).length>0&&<div className="my-collection-chips">{collection.filter(item=>!collectionOptions.some(group=>group.items.includes(item))).map(item=><button key={item} className="selected" onClick={()=>setCollection(v=>v.filter(x=>x!==item))}><Check size={14}/>{item}<X size={12}/></button>)}</div>}</div>
    </section>}
    {tab==="collectibles" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">YOUR MERCH SHELF</span><h2>LYKN Collection Catalogue</h2><p>A growing catalogue of real LYKN merchandise from official releases, tours, concerts, GMMTV shop drops and event benefits. Mark the exact items you own or are waiting for.</p></div><span className="my-space-count">{haveCount} have · {wantCount} wanted</span></div>
      <div className="collectible-status-legend"><span><i className="status-have"/> Have</span><span><i className="status-want"/> Don't have</span><span><i className="status-way"/> On the way</span><span><i className="status-want"/> Want</span></div>
      {collectiblePhotoMessage && <p className="collectible-photo-message" role="status">{collectiblePhotoMessage}</p>}
      <div className="collectible-member-tabs" role="tablist" aria-label="Filter collectibles by member">{["ALL","WILLIAM","WILLIAMEST","LEGO","NUT","HONG","TUI","GROUP"].map(member=><button key={member} role="tab" aria-selected={activeCollectibleMember===member} className={activeCollectibleMember===member?"active":""} onClick={()=>setActiveCollectibleMember(member)}>{member==="ALL"?"All items":member==="GROUP"?"Group / OT5":member}</button>)}</div>
      <div className="collectible-toolbar"><input value={searchCollectibles} onChange={e=>setSearchCollectibles(e.target.value)} placeholder="Search collectibles…"/><span>{filteredCollectibles.length} items</span></div>
      {filteredCollectibles.length===0 ? <div className="my-space-empty"><strong>No verified items in this section yet</strong><span>Member-specific products will be added here as their exact names, variants and images are confirmed.</span></div> :
      <div className="collectible-grid">{filteredCollectibles.map(item=><article className="collectible-card" key={item.id}>
        {collectiblePhotos[item.id]?.length>0&&<div className="collectible-image-gallery">{collectiblePhotos[item.id].map((photo,index)=><div className="collectible-image-frame" key={photo.id}><img src={photo.url} alt={item.title+" community photo "+(index+1)} loading="lazy"/><span className="collectible-photo-credit">{photo.uploader}</span></div>)}</div>}
        <div className="collectible-copy"><span className="collectible-item-type">{item.category} · {item.era}</span><h3>{item.title}</h3><p>{item.note}</p><div className="collectible-source"><span>{item.verification}</span></div>
        <label className="collectible-upload-button"><ImagePlus size={14}/>{collectiblePhotoBusy===item.id?"Uploading…":"Add a community photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={collectiblePhotoBusy!==null} onChange={event=>{const file=event.target.files?.[0];if(file)void uploadCollectiblePhoto(item.id,file);event.currentTarget.value="";}}/></label>
        <div className="collectible-status-buttons">{([["have","Have"],["dont_have","Don't have"],["on_the_way","On the way"],["want","Want"]] as const).map(([value,label])=><button key={value} className={itemStatus[item.id]===value?"selected "+value:""} onClick={()=>void setCollectibleStatus(item.id,value)}>{itemStatus[item.id]===value&&<Check size={12}/>} {label}</button>)}</div></div></article>)}</div>}
      <p className="my-space-footnote">Catalogue policy: only named LYKN products or event items with a documented LYKN connection belong here. GMMTV-wide merchandise is not automatically LYKN merchandise. Random-card designs, poster editions, album inclusions and event benefits will be listed separately only when the exact contents can be verified. Product availability changes; this is a collection tracker, not a live stock feed. Community photos are reviewed before sharing. Upload only photos you own or have permission to share.</p>
    </section>}
    {tab==="streaming" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">INTERNATIONAL + THAILAND</span><h2>Streaming guide centre</h2><p>Choose a platform for a focused guide. Availability and chart rules can differ by region.</p></div><span className="my-space-count">7 platform guides</span></div>
      <div className="streaming-platform-layout"><div className="streaming-platform-list">{platforms.map(item=><button key={item.id} className={activePlatform===item.id?"active":""} onClick={()=>setActivePlatform(item.id)}><span>{item.name}</span><small>{item.region}</small><ChevronRight size={15}/></button>)}</div><article className="streaming-guide-detail"><span className="eyebrow">{platform.region.toUpperCase()}</span><h3>{platform.name}</h3><p>{platform.purpose}</p><ol>{platform.steps.map((step,index)=><li key={step}><span>{index+1}</span>{step}</li>)}</ol><div className="streaming-guide-tip"><Sparkles size={16}/><span>{platform.tip}</span></div><small>Use official platform pages and current fanclub campaign posts for release-specific links. This guide does not promise chart results.</small></article></div>
    </section>}
    {tab==="time" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">PLAN TOGETHER, ANYWHERE</span><h2>Time zone converter</h2><p>Compare the same live time across India, Thailand and other LYKYOU locations.</p></div><span className="my-space-count"><Clock3 size={15}/> Live clock</span></div><div className="timezone-grid"><label>First location<select value={zoneA} onChange={e=>setZoneA(e.target.value)}>{zones.map(([zone,label])=><option value={zone} key={zone}>{label}</option>)}</select><strong>{timeFor(zoneA)}</strong><small>{zoneA}</small></label><button className="timezone-swap" onClick={()=>{setZoneA(zoneB);setZoneB(zoneA);}} aria-label="Swap time zones">⇄</button><label>Second location<select value={zoneB} onChange={e=>setZoneB(e.target.value)}>{zones.map(([zone,label])=><option value={zone} key={zone}>{label}</option>)}</select><strong>{timeFor(zoneB)}</strong><small>{zoneB}</small></label></div><p className="my-space-footnote">Both clocks show the same moment, adjusted for each location's time zone and daylight-saving rules.</p></section>}
    {tab==="themes" && <section className="my-space-panel"><div className="my-space-section-heading"><div><span className="eyebrow">MAKE IT FEEL LIKE YOUR SPACE</span><h2>Theme studio</h2><p>Choose an accent mood for your Space. Your choice is saved on this device.</p></div><span className="my-space-count"><Palette size={15}/> {themes.find(x=>x.id===theme)?.name}</span></div><div className="theme-choice-grid">{themes.map(item=><button key={item.id} className={"theme-choice theme-"+item.id+(theme===item.id?" active":"")} onClick={()=>setTheme(item.id)}><span className="theme-preview"><i/><i/><i/></span><strong>{item.name}</strong><small>{item.description}</small>{theme===item.id&&<span className="theme-selected"><Check size={13}/> Selected</span>}</button>)}</div><div className="pwa-install-card"><div><span className="eyebrow">TAKE YOUR SPACE WITH YOU</span><h3>Install LYKYOU Space</h3><p>Add the Space to your phone's home screen for an app-like experience. Installation depends on your browser and device.</p></div><button className="button-primary" onClick={()=>void beginInstall()}><Download size={15}/> Install Space</button></div>{installMessage&&<p className="install-message">{installMessage}</p>}</section>}
    {tourStep!==null&&<div className="my-space-tour-backdrop"><section className="my-space-tour" role="dialog" aria-modal="true" aria-label="LYKYOU Space quick tour"><button className="tour-close" onClick={completeTour} aria-label="Close tour"><X size={18}/></button><span className="eyebrow">QUICK TOUR · {tourStep+1} OF {tour.length}</span><div className="tour-spark"><Sparkles size={25}/></div><h2>{tour[tourStep].title}</h2><p>{tour[tourStep].text}</p><div className="tour-progress">{tour.map((_,i)=><i key={i} className={i<=tourStep?"done":""}/>)}</div><div><button className="button-quiet" onClick={completeTour}>Skip tour</button><button className="button-primary" onClick={()=>tourStep===tour.length-1?completeTour():setTourStep(v=>(v??0)+1)}>{tourStep===tour.length-1?"Let's go":"Next"} <ChevronRight size={15}/></button></div></section></div>}
  </div>;
}
