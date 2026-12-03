import { useEffect, useRef, useState } from "react";
import {
  ChevronDown, ExternalLink, ListMusic, Maximize2, Minimize2,
  Music2, Pause, Play, SkipBack, SkipForward, Volume2, X,
} from "lucide-react";
import "./space-music-player.css";

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const TRACKS = [
  { title: "Always Been", videoId: "OGNDN-K8RY4", artist: "LYKN" },
  { title: "MAY I?", videoId: "eH7nqC19Sqg", artist: "LYKN" },
  { title: "UMM UMM", videoId: "3B6uubvCtTA", artist: "LYKN" },
  { title: "NO WORRIES", videoId: "ZlStESuBMhE", artist: "LYKN" },
  { title: "CHARM", videoId: "EZ7AO_G0MkE", artist: "LYKN" },
  { title: "TRUST ME", videoId: "9np-lAtCRpQ", artist: "LYKN" },
  { title: "SUGOI", videoId: "nFp4zjAARFs", artist: "LYKN" },
  { title: "TRICK OR TREAT", videoId: "b0V35uxCnmY", artist: "LYKN" },
  { title: "LYKYOU", videoId: "kWm-prKFnok", artist: "LYKN" },
  { title: "FOREGROUND", videoId: "QxQVJatEBT8", artist: "LYKN" },
  { title: "FEEL LIKE ME", videoId: "dtt4SM-vhm0", artist: "LYKN" },
  { title: "IF ONLY", videoId: "hBJDV9A9_8A", artist: "LYKN" },
  { title: "OH MY GOSH", videoId: "J98lNjsgUvA", artist: "LYKN" },
  { title: "NOT AGAIN", videoId: "FS9htOhi24c", artist: "LYKN" },
  { title: "LET'S GO", videoId: "CvTuWXb-8hk", artist: "HONGSHI · HONG" },
  { title: "TASTY", videoId: "fg5DGDB-frw", artist: "NUTDAN · NUT" },
  { title: "FLASHBACK", videoId: "Kq5ZmWrtnW8", artist: "WILLIAM" },
  { title: "BLOOM", videoId: "cqW6CfRZOlc", artist: "TUI" },
  { title: "RICH", videoId: "2dy89J7ROmQ", artist: "LEGO" },
];

const DISMISSED_KEY = "lykyou-space-music-dismissed";
const DEFAULT_VOLUME = 18;

export default function SpaceMusicPlayer() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const currentIndexRef = useRef(0);
  const [visible, setVisible] = useState(() => {
    try { return window.localStorage.getItem(DISMISSED_KEY) !== "true"; }
    catch { return true; }
  });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showPlaylist, setShowPlaylist] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);

  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);

  useEffect(() => {
    if (!visible || !showVideo || !hostRef.current) return;
    let disposed = false;

    const createPlayer = () => {
      if (disposed || !window.YT?.Player || !hostRef.current || playerRef.current) return;
      playerRef.current = new window.YT.Player(hostRef.current, {
        width: "356",
        height: "200",
        videoId: TRACKS[currentIndexRef.current].videoId,
        playerVars: {
          autoplay: 1,
          controls: 1,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: any) => {
            event.target.setVolume(volume);
            setIsReady(true);
          },
          onStateChange: (event: any) => {
            const playing = event.data === 1;
            setIsPlaying(playing);
            if (event.data === 0) {
              const next = (currentIndexRef.current + 1) % TRACKS.length;
              currentIndexRef.current = next;
              setCurrentIndex(next);
              event.target.loadVideoById(TRACKS[next].videoId);
              event.target.setVolume(volume);
              event.target.playVideo();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      createPlayer();
    } else {
      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previousReady?.();
        createPlayer();
      };
      const existingScript = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
      if (!existingScript) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(script);
      }
    }

    return () => {
      disposed = true;
      try { playerRef.current?.destroy(); } catch { /* player may not have initialized */ }
      playerRef.current = null;
      setIsReady(false);
      setIsPlaying(false);
    };
  }, [visible, showVideo]);

  useEffect(() => {
    if (isReady) playerRef.current?.setVolume(volume);
  }, [volume, isReady]);

  const selectTrack = (index: number) => {
    const next = (index + TRACKS.length) % TRACKS.length;
    currentIndexRef.current = next;
    setCurrentIndex(next);
    if (showVideo && playerRef.current) {
      playerRef.current.loadVideoById(TRACKS[next].videoId);
      playerRef.current.setVolume(volume);
      playerRef.current.playVideo();
    } else {
      setShowVideo(true);
    }
  };

  const togglePlayback = () => {
    if (!showVideo) {
      setShowVideo(true);
      return;
    }
    if (!isReady) return;
    if (isPlaying) playerRef.current?.pauseVideo();
    else playerRef.current?.playVideo();
  };

  const closeVideo = () => {
    try { playerRef.current?.pauseVideo(); } catch { /* player may not be ready */ }
    setShowVideo(false);
    setIsExpanded(false);
  };

  const openPlayer = () => {
    try { window.localStorage.removeItem(DISMISSED_KEY); } catch { /* storage may be unavailable */ }
    setVisible(true);
  };

  const closePlayer = () => {
    try { window.localStorage.setItem(DISMISSED_KEY, "true"); } catch { /* storage may be unavailable */ }
    setVisible(false);
    setShowVideo(false);
    setIsExpanded(false);
  };

  if (!visible) {
    return (
      <button className="space-music-reopen" type="button" onClick={openPlayer} aria-label="Open LYKN music player">
        <Music2 size={17} />
        <span>LYKN playlist</span>
      </button>
    );
  }

  return (
    <aside className="space-music-dock" aria-label="LYKN mini music player">
      {showVideo && (
        <section className={`space-music-video-panel${isExpanded ? " is-expanded" : ""}`} aria-label="YouTube video player">
          <div className="space-music-video-heading">
            <span><Music2 size={13} /> NOW PLAYING · {TRACKS[currentIndex].title}</span>
            <div>
              <button className="space-music-icon-button" type="button" onClick={() => setIsExpanded(v => !v)} aria-label={isExpanded ? "Shrink video" : "Expand video"}>
                {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
              <button className="space-music-icon-button" type="button" onClick={closeVideo} aria-label="Close video panel">
                <X size={16} />
              </button>
            </div>
          </div>
          <div className="space-music-youtube-host" ref={hostRef} />
        </section>
      )}

      <div className="space-music-player">
        <div className="space-music-dock-main">
          <div className="space-music-cover" aria-hidden="true"><Music2 size={18} /></div>
          <div className="space-music-track">
            <strong>{TRACKS[currentIndex].title}</strong>
            <span>{TRACKS[currentIndex].artist}</span>
          </div>
          <div className="space-music-controls">
            <button type="button" onClick={() => selectTrack(currentIndex - 1)} aria-label="Previous song"><SkipBack size={16} /></button>
            <button className="space-music-play" type="button" onClick={togglePlayback} aria-label={isPlaying ? "Pause" : "Play"}>
              {isPlaying ? <Pause size={17} /> : <Play size={17} />}
            </button>
            <button type="button" onClick={() => selectTrack(currentIndex + 1)} aria-label="Next song"><SkipForward size={16} /></button>
          </div>
          <button className="space-music-icon-button space-music-list-toggle" type="button" onClick={() => setShowPlaylist(v => !v)} aria-label="Show playlist" aria-expanded={showPlaylist}>
            {showPlaylist ? <ChevronDown size={16} /> : <ListMusic size={16} />}
          </button>
          <button className="space-music-icon-button space-music-dismiss" type="button" onClick={closePlayer} aria-label="Close music player"><X size={16} /></button>
        </div>

        <div className="space-music-dock-bottom">
          <span className={isPlaying ? "is-playing" : ""}>{isPlaying ? "PLAYING" : showVideo ? "VIDEO OPEN" : "LYKN SOUNDTRACK"}</span>
          <div className="space-music-volume">
            <Volume2 size={13} />
            <input aria-label="Music volume" type="range" min="0" max="100" value={volume} onChange={event => setVolume(Number(event.target.value))} />
          </div>
          {showVideo && <a href={`https://www.youtube.com/watch?v=${TRACKS[currentIndex].videoId}`} target="_blank" rel="noreferrer" aria-label="Open current video on YouTube"><ExternalLink size={13} /></a>}
        </div>

        {showPlaylist && (
          <div className="space-music-playlist">
            {TRACKS.map((track, index) => (
              <button key={track.videoId} type="button" className={index === currentIndex ? "is-current" : ""} onClick={() => selectTrack(index)}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{track.title}</strong>
                <small>{track.artist}</small>
                {index === currentIndex && <span className="space-music-now-playing">NOW</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
