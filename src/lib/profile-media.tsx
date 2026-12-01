import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const BUCKET = "profile-media";
const SIGNED_URL_SECONDS = 3600;

export function getProfileMediaPath(value?: string | null): string | null {
  if (!value) return null;
  const marker = "/storage/v1/object/public/space-media/";
  if (value.includes(marker)) {
    try { return decodeURIComponent(value.split(marker)[1].split("?")[0]); }
    catch { return value.split(marker)[1].split("?")[0]; }
  }
  if (value.startsWith("avatars/") || value.startsWith("covers/")) return value;
  return null;
}

export async function resolveProfileMediaUrl(value?: string | null): Promise<string> {
  if (!value || !supabase) return "";
  const path = getProfileMediaPath(value);
  if (!path) return value;
  if (value.startsWith("http") && value.includes("/storage/v1/object/public/space-media/")) return value;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS);
  return error ? "" : data.signedUrl;
}

export function useProfileMediaUrl(value?: string | null): string {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    setUrl("");
    void resolveProfileMediaUrl(value).then((next) => { if (active) setUrl(next); });
    return () => { active = false; };
  }, [value]);
  return url;
}

export function ProfileMediaImage({
  src, alt = "", className, draggable = false,
}: {
  src?: string | null; alt?: string; className?: string; draggable?: boolean;
}) {
  const url = useProfileMediaUrl(src);
  if (!url) return null;
  return <img src={url} alt={alt} className={className} draggable={draggable}
    onContextMenu={(event) => event.preventDefault()}
    onDragStart={(event) => event.preventDefault()} />;
}
