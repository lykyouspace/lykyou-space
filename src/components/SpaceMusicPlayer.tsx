import { useState } from "react";
import { Music2, X, ExternalLink } from "lucide-react";
import "./space-music-player.css";

const VIDEO_ID = "OGNDN-K8RY4";
const DISMISSED_KEY = "lykyou-space-music-dismissed";

export default function SpaceMusicPlayer() {
  const [expanded, setExpanded] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISSED_KEY) !== "true";
    } catch {
      return true;
    }
  });

  const openPlayer = () => {
    try { window.localStorage.removeItem(DISMISSED_KEY); } catch { /* storage may be unavailable */ }
    setExpanded(true);
  };

  const closePlayer = () => {
    try { window.localStorage.setItem(DISMISSED_KEY, "true"); } catch { /* storage may be unavailable */ }
    setExpanded(false);
  };

  if (!expanded) {
    return (
      <button className="space-music-reopen" type="button" onClick={openPlayer} aria-label="Open Always Been music player">
        <Music2 size={17} />
        <span>Always Been</span>
      </button>
    );
  }

  return (
    <aside className="space-music-player" aria-label="LYKN background music player">
      <div className="space-music-player-heading">
        <div className="space-music-track">
          <span className="space-music-kicker"><Music2 size={12} /> SPACE SOUNDTRACK</span>
          <strong>Always Been</strong>
          <span>LYKN · Official Music Video</span>
        </div>
        <button className="space-music-close" type="button" onClick={closePlayer} aria-label="Close music player">
          <X size={17} />
        </button>
      </div>
      <iframe
        title="LYKN - Always Been official music video"
        src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&controls=1&playsinline=1&rel=0&modestbranding=1`}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
      <div className="space-music-player-footer">
        <span>If sound doesn't start, press play in the video.</span>
        <a href={`https://www.youtube.com/watch?v=${VIDEO_ID}`} target="_blank" rel="noreferrer" aria-label="Open official video on YouTube">
          <ExternalLink size={13} />
        </a>
      </div>
    </aside>
  );
}
