import { useCallback, useEffect, useState } from "react";
import { Check, ImagePlus, RefreshCw, ShieldAlert, X } from "lucide-react";
import { useAuth, useStaffRole } from "../lib/auth";
import { supabase } from "../lib/supabase";
import "./my-space.css";

type PendingPhoto = { id: string; collectible_id: string; uploader_id: string; storage_path: string; created_at: string; url: string; uploader: string };

export default function CollectiblePhotoReviewPanel() {
  const { user } = useAuth();
  const { isModerator } = useStaffRole();
  const [rows, setRows] = useState<PendingPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    if (!supabase || !user || !isModerator) return;
    setLoading(true);
    const { data, error } = await supabase.from("collectible_image_uploads")
      .select("id,collectible_id,uploader_id,storage_path,created_at")
      .eq("status", "pending").order("created_at", { ascending: true });
    if (error) { setMessage(error.message); setLoading(false); return; }
    const ids = [...new Set((data || []).map((row: any) => row.uploader_id))];
    const { data: profiles } = ids.length ? await supabase.from("profiles").select("id,username,display_name").in("id", ids) : { data: [] as any[] };
    const names = Object.fromEntries((profiles || []).map((profile: any) => [profile.id, profile.display_name || profile.username || "LYKYOU"]));
    const prepared: PendingPhoto[] = [];
    for (const row of data || []) {
      const { data: signed } = await supabase.storage.from("collectible-photos").createSignedUrl(row.storage_path, 900);
      if (signed?.signedUrl) prepared.push({ ...row, url: signed.signedUrl, uploader: names[row.uploader_id] || "LYKYOU" });
    }
    setRows(prepared);
    setLoading(false);
  }, [user?.id, isModerator]);

  useEffect(() => { void refresh(); }, [refresh]);

  const review = async (row: PendingPhoto, status: "approved" | "rejected") => {
    if (!supabase || !user) return;
    setBusyId(row.id); setMessage("");
    const { error } = await supabase.from("collectible_image_uploads").update({
      status, reviewed_by: user.id, reviewed_at: new Date().toISOString()
    }).eq("id", row.id);
    if (error) { setMessage(error.message); setBusyId(null); return; }
    if (status === "rejected") {
      const { error: cleanupError } = await supabase.storage.from("collectible-photos").remove([row.storage_path]);
      if (cleanupError) setMessage("Photo rejected, but its file could not be removed: " + cleanupError.message);
    }
    setRows(current => current.filter(item => item.id !== row.id));
    if (status === "approved") setMessage("Photo approved and added to the shared catalogue.");
    setBusyId(null);
  };

  if (!isModerator) return null;
  return <section className="admin-hq-section collectible-photo-review">
    <div className="admin-section-heading"><div><h3><ImagePlus size={17}/> Community collectible photos</h3><p>Review member-contributed images before they appear to everyone in the catalogue.</p></div><button className="button-outline button-small" onClick={() => void refresh()} disabled={loading}><RefreshCw size={14}/> Refresh</button></div>
    {message && <p className="collectible-review-message" role="status">{message}</p>}
    {loading ? <p className="admin-muted">Loading photo submissions…</p> : rows.length === 0 ? <p className="admin-muted">No collectible photos are waiting for review.</p> : <div className="collectible-review-grid">{rows.map(row => <article className="collectible-review-card" key={row.id}>
      <img src={row.url} alt={"Submitted catalogue photo for " + row.collectible_id}/>
      <div><strong>{row.collectible_id.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ")}</strong><span>Submitted by {row.uploader}</span><small>{new Date(row.created_at).toLocaleString()}</small></div>
      <div className="collectible-review-actions"><button onClick={() => void review(row,"approved")} disabled={busyId!==null}><Check size={14}/> Approve</button><button onClick={() => void review(row,"rejected")} disabled={busyId!==null}><X size={14}/> Reject</button></div>
    </article>)}</div>}
    <p className="collectible-review-footnote"><ShieldAlert size={14}/> Approve only clear photos of the named item. Duplicate, unrelated or inappropriate uploads should be rejected.</p>
  </section>;
}
