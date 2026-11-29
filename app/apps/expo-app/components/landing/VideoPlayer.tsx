import Hls from "hls.js";
import { CSSProperties, PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import {
  IconCheck,
  IconMaximize,
  IconMinimize,
  IconPictureInPicture,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconRewindBackward10,
  IconRewindForward10,
  IconSettings,
  IconVolume,
  IconVolume2,
  IconVolume3,
  IconX,
} from "@tabler/icons-react-native";
import { Episode } from "@/types/Content";
import { PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import { videoHlsConfig } from "@/utils/hlsConfig";
import { isAppleSafari } from "@/utils/isAppleSafari";
import { useResumePosition } from "@/utils/useResumePosition";
import { previewSeconds, requiresSignedToken, resolvePlayback } from "@/utils/getPlaybackUri";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { episodeImage } from "@/utils/muxImage";
// Brand gold — matches the sibling audio player and the platform's design language
// (was an off-brand red/pink).
const ACCENT = "#DFB50C";
const IDLE_MS = 2600;
const WIDE_BP = 960;
const PHONE_BP = 600;

const fmt = (input: number) => {
  const s = Number.isFinite(input) && input > 0 ? input : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
};

const goToPricing = () => router.push("/priser");

const ratioFromClientX = (clientX: number, el: HTMLElement) => {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0) return 0;
  return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
};

/* Cross-browser fullscreen helpers (Safari still needs the webkit prefix). */
const fsElement = (): Element | null =>
  document.fullscreenElement ?? (document as unknown as { webkitFullscreenElement?: Element }).webkitFullscreenElement ?? null;

const requestFs = (node: HTMLElement) => {
  const fn = node.requestFullscreen ?? (node as unknown as { webkitRequestFullscreen?: () => Promise<void> }).webkitRequestFullscreen;
  try {
    void fn?.call(node);
  } catch {
    /* ignore */
  }
};

const exitFs = () => {
  const fn = document.exitFullscreen ?? (document as unknown as { webkitExitFullscreen?: () => Promise<void> }).webkitExitFullscreen;
  try {
    void fn?.call(document);
  } catch {
    /* ignore */
  }
};

interface VideoPlayerProps {
  episode: Episode;
  onClose: () => void;
  /** Embed the player in the page flow (no fixed backdrop, no close button) —
      used by the episode detail page. Default is the full-screen overlay. */
  inline?: boolean;
  /** Entitled viewers (members) stream the full episode over a signed url;
      without it, premium episodes resolve to their short public preview clip
      and then surface the membership paywall. */
  entitled?: boolean;
  /** Fired when the video track can't load (fatal HLS error, e.g. Mux still
      processing → 412 "Playback ID not ready"). Lets the host fall back to the
      episode's audio track. The player also shows its own error overlay. */
  onError?: () => void;
}

/**
 * Public, web-only video player: a theater video pane.
 * Full control set (draggable seek with buffered
 * range, ±10s skip, volume, playback speed, picture-in-picture, fullscreen,
 * keyboard shortcuts). Controls stay interactive in windowed mode and only
 * auto-hide in fullscreen.
 *
 * Premium episodes resolve through `resolvePlayback`: a member streams the real
 * episode over a signed Mux url, and everyone else gets the separate ~30s preview
 * clip, whose file does not contain the rest of the episode. The timer here only
 * decides when the paywall appears — the boundary is the file itself.
 */
export const VideoPlayer = ({ episode, onClose, inline = false, entitled = false, onError }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const videoWrapRef = useRef<HTMLDivElement>(null);
  const seekRef = useRef<HTMLDivElement>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewEndedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showVolume, setShowVolume] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [isWide, setIsWide] = useState(() => typeof window !== "undefined" && window.innerWidth >= WIDE_BP);
  // Phone-width: trim the control row (drop PiP, tighten spacing/padding) so no
  // button overflows the screen edge.
  const [isPhone, setIsPhone] = useState(() => typeof window !== "undefined" && window.innerWidth < PHONE_BP);
  // The video stream couldn't load (fatal HLS error — most often Mux still processing
  // a freshly uploaded asset → 412 "Playback ID not ready"). retryNonce forces the
  // load effect to re-run when the user taps "Prøv igen".
  const [loadError, setLoadError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const [token, setToken] = useState<string | undefined>();

  /* This overlay serves two callers: the public podcasts page (entitled=false)
     and the members' video overlay (entitled=isMember). It used to build a
     public URL by hand for both, so a paying member watching a premium episode
     was streamed the same unprotected file as everyone else. Members now get a
     signed url; everyone else gets the preview clip. */
  useEffect(() => {
    let cancelled = false;
    if (entitled && requiresSignedToken(episode, true)) {
      getPlaybackToken(episode.id, "video").then((t) => {
        if (!cancelled) setToken(t ?? undefined);
      });
    } else {
      setToken(undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [episode, entitled]);

  // Keep onError in a ref so the load effect doesn't re-attach HLS every render when
  // the host passes an inline callback.
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);
  const handleFatalError = useCallback(() => {
    setIsLoading(false);
    setLoadError(true);
    onErrorRef.current?.();
  }, []);

  const videoId = episode.video_playback_id || episode.playback_id;
  const playback = resolvePlayback(episode, { video: true, token, entitled });
  const src = playback.url;
  /* The preview clip's frame, not the episode's: a premium episode's own public
     playback id stops serving images once it is revoked. */
  const poster = episodeImage(episode, { video: true });

  const isPreview = !entitled && (!!episode.premium || !!episode.video_premium);
  const cap = previewSeconds(episode);
  const seekMax = isPreview ? cap : duration || 0;
  /* Resume where this episode was left. A preview opts out: the clip runs only
     to the cap, so a stored position would sit at its end and raise the paywall
     as soon as the overlay opened. */
  const resume = useResumePosition(episode.id, !isPreview);
  /* One seek per attach: `loadedmetadata` fires again on a source swap. */
  const resumeAppliedRef = useRef(false);

  useEffect(() => {
    return () => resume.flush();
  }, [resume]);

  /* Load the HLS source (or native HLS on Safari). Re-runs per episode. */
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    setPreviewEnded(false);
    setCurrent(0);
    setIsLoading(true);
    setLoadError(false);

    // Use native HLS ONLY on Apple/WebKit, where it truly works and where hls.js
    // trips CORS on Mux chunks and OOM-crashes iOS. Everywhere else, native
    // canPlayType("...mpegurl") lies: desktop/Android Chrome return "maybe" but
    // fail to decode the .m3u8 (the player hangs), so they must use hls.js (MSE).
    if (el.canPlayType("application/vnd.apple.mpegurl") && isAppleSafari()) {
      el.src = src;
    } else if (Hls.isSupported()) {
      const hls = new Hls(videoHlsConfig);
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(el);
      // A fatal hls.js error (e.g. manifestLoadError carrying Mux's 412) is
      // unrecoverable — surface it instead of spinning forever.
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data?.fatal) handleFatalError();
      });
    } else if (el.canPlayType("application/vnd.apple.mpegurl")) {
      // Last resort: a non-Apple engine that only offers native HLS.
      el.src = src;
    }

    void el.play().catch(() => {
      /* Autoplay may be blocked before a gesture — user can hit play. */
    });

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [episode.id, src, retryNonce, handleFatalError]);

  /* Playback rate resets on each new source — re-apply. */
  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed, episode.id]);

  /* Reflect mute/volume onto the element. */
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.volume = volume;
    el.muted = muted || volume === 0;
  }, [volume, muted]);

  /* Track fullscreen changes (incl. user pressing Esc or the browser control). */
  useEffect(() => {
    const onFs = () => setIsFullscreen(fsElement() === videoWrapRef.current);
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("webkitfullscreenchange", onFs);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("webkitfullscreenchange", onFs);
    };
  }, []);

  /* Responsive: rail sits beside the video on wide screens, below on narrow. */
  useEffect(() => {
    const onResize = () => {
      setIsWide(window.innerWidth >= WIDE_BP);
      setIsPhone(window.innerWidth < PHONE_BP);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* Keep the preview-ended ref in sync for the (stable) MediaSession handlers. */
  useEffect(() => {
    previewEndedRef.current = previewEnded;
  }, [previewEnded]);

  /* Stop playback when navigating away — the screen can stay mounted on web, so
     pause on blur to avoid a backgrounded episode playing over the next one.
     Background-tab playback (MediaSession) is unaffected. */
  useFocusEffect(
    useCallback(() => {
      return () => {
        videoRef.current?.pause();
      };
    }, []),
  );

  /* Push now-playing metadata to the OS (lock screen / notification / media keys)
     so the audio keeps playing — with controls — when the tab is backgrounded. */
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: episode.title ?? "PL Showet",
        artist: "PL Showet",
        album: episode.tag ?? "Video",
        artwork: poster ? [{ src: poster, sizes: "512x512", type: "image/jpeg" }] : [],
      });
    } catch {
      /* MediaMetadata unsupported — controls still work without artwork. */
    }
  }, [episode.id, episode.title, episode.tag, poster]);

  /* Wire lock-screen transport controls. Handlers read the live <video> element
     (+ a ref for preview state) so they never go stale. Registered per source. */
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;

    const clampSeek = (t: number) => {
      const el = videoRef.current;
      const limit = isPreview ? cap : el?.duration || t;
      return Math.min(Math.max(0, t), limit);
    };
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* Some UAs don't support every action — ignore. */
      }
    };

    set("play", () => {
      const el = videoRef.current;
      if (el && !previewEndedRef.current) void el.play().catch(() => {});
    });
    set("pause", () => videoRef.current?.pause());
    set("seekbackward", (details) => {
      const el = videoRef.current;
      if (el) el.currentTime = clampSeek((el.currentTime || 0) - (details.seekOffset || 10));
    });
    set("seekforward", (details) => {
      const el = videoRef.current;
      if (el) el.currentTime = clampSeek((el.currentTime || 0) + (details.seekOffset || 10));
    });
    set("seekto", (details) => {
      const el = videoRef.current;
      if (el && typeof details.seekTime === "number") el.currentTime = clampSeek(details.seekTime);
    });

    return () => {
      (["play", "pause", "seekbackward", "seekforward", "seekto"] as MediaSessionAction[]).forEach((a) => set(a, null));
    };
  }, [episode.id, isPreview]);

  /* Reflect play/pause state to the OS widget. */
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
  }, [isPlaying]);

  /* Report playback position so the lock-screen scrubber tracks progress. */
  const updatePositionState = () => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
    const el = videoRef.current;
    const d = el?.duration;
    if (!el || !Number.isFinite(d) || !d || d <= 0) return;
    try {
      navigator.mediaSession.setPositionState({ duration: d, position: Math.min(el.currentTime, d), playbackRate: el.playbackRate || 1 });
    } catch {
      /* Ignore invalid-state races. */
    }
  };

  const showControls = useCallback(() => {
    setControlsVisible(true);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      // Only auto-hide in fullscreen; windowed controls stay put so buttons never dodge a click.
      if (videoRef.current && !videoRef.current.paused && fsElement()) setControlsVisible(false);
    }, IDLE_MS);
  }, []);

  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (previewEnded) {
      goToPricing();
      return;
    }
    if (el.paused) void el.play().catch(() => {});
    else el.pause();
  }, [previewEnded]);

  const seekTo = useCallback(
    (time: number) => {
      const el = videoRef.current;
      if (!el) return;
      const clamped = Math.min(isPreview ? cap : el.duration || time, Math.max(0, time));
      el.currentTime = clamped;
      setCurrent(clamped);
      if (isPreview && clamped < cap) setPreviewEnded(false);
    },
    [isPreview],
  );

  const skip = useCallback((delta: number) => seekTo((videoRef.current?.currentTime || 0) + delta), [seekTo]);

  const toggleFullscreen = useCallback(() => {
    const node = videoWrapRef.current;
    if (!node) return;
    if (fsElement() === node) exitFs();
    else requestFs(node);
  }, []);

  const togglePip = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (document.pictureInPictureElement) void document.exitPictureInPicture().catch(() => {});
    else void el.requestPictureInPicture?.().catch(() => {});
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      if (!next && volume === 0) setVolume(0.5);
      return next;
    });
  }, [volume]);

  const close = useCallback(() => {
    if (fsElement()) exitFs();
    onClose();
  }, [onClose]);

  /* Keyboard shortcuts scoped to the player. */
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          skip(-5);
          break;
        case "ArrowRight":
          e.preventDefault();
          skip(5);
          break;
        case "j":
          skip(-10);
          break;
        case "l":
          skip(10);
          break;
        case "ArrowUp":
          e.preventDefault();
          setMuted(false);
          setVolume((v) => Math.min(1, Math.round((v + 0.05) * 100) / 100));
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume((v) => Math.max(0, Math.round((v - 0.05) * 100) / 100));
          break;
        case "m":
          toggleMute();
          break;
        case "f":
          toggleFullscreen();
          break;
        case "Escape":
          if (!fsElement()) close();
          break;
        default:
          if (e.key >= "0" && e.key <= "9") seekTo(((duration || 0) * Number(e.key)) / 10);
      }
      showControls();
    },
    [togglePlay, skip, toggleMute, toggleFullscreen, close, seekTo, duration, showControls],
  );

  /* Seek-bar dragging (pointer capture so drags can leave the track). */
  const onSeekPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!seekRef.current) return;
    setScrubbing(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    seekTo(ratioFromClientX(e.clientX, seekRef.current) * seekMax);
  };
  const onSeekPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!scrubbing || !seekRef.current) return;
    seekTo(ratioFromClientX(e.clientX, seekRef.current) * seekMax);
  };
  const onSeekPointerUp = () => setScrubbing(false);

  const onVolumePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const track = e.currentTarget;
    const r = ratioFromClientX(e.clientX, track);
    setVolume(Math.round(r * 100) / 100);
    setMuted(r === 0);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onVolumePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    setVolume(Math.round(ratioFromClientX(e.clientX, e.currentTarget) * 100) / 100);
  };

  const playedPct = seekMax > 0 ? (Math.min(current, seekMax) / seekMax) * 100 : 0;
  const bufferedPct = seekMax > 0 ? (Math.min(buffered, seekMax) / seekMax) * 100 : 0;
  const effectiveVolume = muted ? 0 : volume;
  const VolIcon = effectiveVolume === 0 ? IconVolume3 : effectiveVolume < 0.5 ? IconVolume2 : IconVolume;
  // Windowed controls never hide, so the fullscreen button can't dodge a click.
  const overlayControls = !isFullscreen || controlsVisible || !isPlaying || scrubbing || showSpeedMenu;

  return (
    <div style={inline ? styles.inlineRoot : { ...styles.backdrop, padding: isPhone ? 8 : 24 }} onClick={inline ? undefined : close}>
      <style>{`@keyframes vp-spin{to{transform:rotate(360deg)}}@keyframes vp-pulse{0%,100%{opacity:.6;transform:scale(.92)}50%{opacity:1;transform:scale(1)}}`}</style>
      <div style={{ ...styles.theater, ...(inline ? styles.theaterInline : null), flexDirection: isWide ? "row" : "column" }} onClick={(e) => e.stopPropagation()}>
        <div
          ref={videoWrapRef}
          style={{ ...styles.videoWrap, ...(isFullscreen ? styles.videoWrapFullscreen : null) }}
          onMouseMove={showControls}
          onMouseLeave={() => isFullscreen && isPlaying && setControlsVisible(false)}
          onKeyDown={onKeyDown}
          tabIndex={0}
        >
          <video
            ref={videoRef}
            poster={poster}
            playsInline
            style={styles.video}
            onClick={togglePlay}
            onDoubleClick={toggleFullscreen}
            onPlaying={() => {
              setIsPlaying(true);
              setIsLoading(false);
              showControls();
            }}
            onPause={() => {
              setIsPlaying(false);
              setControlsVisible(true);
            }}
            onWaiting={() => setIsLoading(true)}
            onCanPlay={() => setIsLoading(false)}
            onLoadedMetadata={(e) => {
              const el = e.target as HTMLVideoElement;
              setDuration(el.duration);
              updatePositionState();

              /* Pick up where this episode was left; null starts it at 0. */
              if (resumeAppliedRef.current) return;
              resumeAppliedRef.current = true;

              const resumeAt = resume.read(el.duration);
              if (resumeAt !== null) {
                el.currentTime = resumeAt;
                setCurrent(resumeAt);
              }
            }}
            onProgress={(e) => {
              const v = e.target as HTMLVideoElement;
              if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
            }}
            onTimeUpdate={(e) => {
              const t = (e.target as HTMLVideoElement).currentTime;
              if (isPreview && t >= cap) {
                const v = e.target as HTMLVideoElement;
                v.pause();
                v.currentTime = cap;
                setCurrent(cap);
                setPreviewEnded(true);
                setIsPlaying(false);
                return;
              }
              if (!scrubbing) setCurrent(t);
              updatePositionState();

              /* Remember the position; `track` throttles the writes. */
              resume.track(t);
            }}
            onEnded={() => setIsPlaying(false)}
            onError={handleFatalError}
          />

          {/* Branded buffering loader: PL crest inside a sweeping accent ring. */}
          {isLoading && !previewEnded && (
            <div style={styles.center} onClick={togglePlay}>
              <div style={styles.loader}>
                <div style={styles.loaderRing} />
                <img src="/images/pllogo.png" alt="" style={styles.loaderMark} />
              </div>
            </div>
          )}

          {/* Center play affordance when paused */}
          {!isLoading && !isPlaying && !previewEnded && (
            <div style={styles.center} onClick={togglePlay}>
              <div style={styles.bigPlay}>
                <IconPlayerPlayFilled size={34} color="#0D0013" />
              </div>
            </div>
          )}

          {/* Premium paywall */}
          {previewEnded && (
            <div style={styles.paywall} onClick={(e) => e.stopPropagation()}>
              <div style={styles.paywallTitle}>Forhåndsvisningen er slut</div>
              <div style={styles.paywallSub}>Bliv medlem for at se hele afsnittet — og alt det andet premium-indhold.</div>
              <button type="button" onClick={goToPricing} style={styles.paywallBtn}>
                BLIV MEDLEM
              </button>
            </div>
          )}

          {/* Video couldn't load (Mux still processing / unavailable). Shown when the
              host doesn't fall back to audio (e.g. no audio track). */}
          {loadError && !previewEnded && (
            <div style={styles.paywall} onClick={(e) => e.stopPropagation()}>
              <div style={styles.paywallTitle}>Videoen kan ikke afspilles</div>
              <div style={styles.paywallSub}>Den bliver stadig behandlet eller er midlertidigt utilgængelig. Prøv igen om lidt.</div>
              <button
                type="button"
                onClick={() => {
                  setLoadError(false);
                  setIsLoading(true);
                  setRetryNonce((n) => n + 1);
                }}
                style={styles.paywallBtn}
              >
                PRØV IGEN
              </button>
            </div>
          )}

          {/* Top scrim: title + close */}
          <div style={{ ...styles.topBar, ...(overlayControls ? null : styles.hidden) }}>
            <div style={styles.topMeta}>
              <div style={styles.topTitle}>{episode.title}</div>
              <div style={styles.topSub}>{isPreview ? "FORHÅNDSVISNING · 30 SEK" : (episode.tag ?? "VIDEO")}</div>
            </div>
            {!inline && (
              <button type="button" onClick={close} aria-label="Luk" style={styles.iconBtn}>
                <IconX size={22} color="#FFFFFF" />
              </button>
            )}
          </div>

          {/* Bottom scrim: seek bar + controls */}
          <div style={{ ...styles.bottomBar, ...(overlayControls ? null : styles.hidden) }}>
            <div
              ref={seekRef}
              style={styles.seekTrack}
              onPointerDown={onSeekPointerDown}
              onPointerMove={onSeekPointerMove}
              onPointerUp={onSeekPointerUp}
            >
              <div style={styles.seekRail} />
              <div style={{ ...styles.seekBuffered, width: `${bufferedPct}%` }} />
              <div style={{ ...styles.seekPlayed, width: `${playedPct}%` }} />
              <div style={{ ...styles.seekKnob, left: `${playedPct}%`, opacity: overlayControls ? 1 : 0 }} />
            </div>

            <div style={{ ...styles.controls, gap: isPhone ? 0 : 4 }}>
              <button type="button" onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Afspil"} style={styles.iconBtn}>
                {isPlaying ? <IconPlayerPauseFilled size={24} color="#FFFFFF" /> : <IconPlayerPlayFilled size={24} color="#FFFFFF" />}
              </button>
              <button type="button" onClick={() => skip(-10)} aria-label="10 sekunder tilbage" style={styles.iconBtn}>
                <IconRewindBackward10 size={22} color="#FFFFFF" />
              </button>
              <button type="button" onClick={() => skip(10)} aria-label="10 sekunder frem" style={styles.iconBtn}>
                <IconRewindForward10 size={22} color="#FFFFFF" />
              </button>

              <div style={styles.volumeGroup} onMouseEnter={() => setShowVolume(true)} onMouseLeave={() => setShowVolume(false)}>
                <button type="button" onClick={toggleMute} aria-label="Lyd til/fra" style={styles.iconBtn}>
                  <VolIcon size={22} color="#FFFFFF" />
                </button>
                <div
                  style={{ ...styles.volumeTrack, width: showVolume ? 72 : 0, opacity: showVolume ? 1 : 0 }}
                  onPointerDown={onVolumePointer}
                  onPointerMove={onVolumePointerMove}
                >
                  <div style={styles.volumeRail} />
                  <div style={{ ...styles.volumeFill, width: `${effectiveVolume * 100}%` }} />
                  <div style={{ ...styles.volumeKnob, left: `${effectiveVolume * 100}%` }} />
                </div>
              </div>

              <div style={styles.time}>
                {fmt(current)} <span style={styles.timeSep}>/</span> {fmt(seekMax)}
              </div>

              <div style={styles.spacer} />

              <div style={styles.menuAnchor}>
                {showSpeedMenu && (
                  <div style={styles.speedMenu} onMouseLeave={() => setShowSpeedMenu(false)}>
                    <div style={styles.speedMenuTitle}>Hastighed</div>
                    {PLAYBACK_SPEEDS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setSpeed(s);
                          setShowSpeedMenu(false);
                        }}
                        style={styles.speedItem}
                      >
                        <span style={{ width: 16, display: "inline-flex" }}>{s === speed && <IconCheck size={15} color={ACCENT} />}</span>
                        {s === 1 ? "Normal" : `${s}×`}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setShowSpeedMenu((v) => !v)}
                  aria-label="Indstillinger"
                  style={{ ...styles.iconBtn, ...(showSpeedMenu ? styles.iconBtnActive : null) }}
                >
                  <IconSettings size={22} color="#FFFFFF" />
                </button>
              </div>

              {speed !== 1 && <div style={styles.speedBadge}>{speed}×</div>}

              {/* PiP is desktop-only — it's rarely usable on phones and its
                  removal keeps the control row from overflowing narrow screens. */}
              {!isPhone && (
                <button type="button" onClick={togglePip} aria-label="Billede-i-billede" style={styles.iconBtn}>
                  <IconPictureInPicture size={22} color="#FFFFFF" />
                </button>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Afslut fuldskærm" : "Fuldskærm"}
                style={styles.iconBtn}
              >
                {isFullscreen ? <IconMinimize size={22} color="#FFFFFF" /> : <IconMaximize size={22} color="#FFFFFF" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, CSSProperties> = {
  backdrop: {
    position: "fixed",
    inset: 0,
    zIndex: 1100,
    background: "rgba(3,0,6,0.88)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    boxSizing: "border-box",
  },
  theater: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: 16,
    width: "100%",
    maxWidth: 1200,
    maxHeight: "92vh",
  },
  inlineRoot: {
    position: "relative",
    width: "100%",
    display: "flex",
    justifyContent: "center",
  },
  theaterInline: {
    maxWidth: "100%",
    maxHeight: "none",
  },
  videoWrap: {
    position: "relative",
    flex: 1,
    minWidth: 0,
    width: "100%",
    aspectRatio: "16 / 9",
    maxHeight: "84vh",
    background: "#000",
    borderRadius: 12,
    overflow: "hidden",
    boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
    outline: "none",
    userSelect: "none",
  },
  videoWrapFullscreen: {
    width: "100vw",
    height: "100vh",
    maxHeight: "none",
    aspectRatio: "auto",
    borderRadius: 0,
  },
  video: {
    width: "100%",
    height: "100%",
    background: "#000",
    display: "block",
    objectFit: "contain",
    cursor: "pointer",
  },
  center: {
    position: "absolute",
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  bigPlay: {
    width: 76,
    height: 76,
    borderRadius: 38,
    background: "rgba(255,255,255,0.92)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 4,
    boxShadow: "0 6px 24px rgba(0,0,0,0.4)",
  },
  loader: {
    position: "relative",
    width: 74,
    height: 74,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  loaderRing: {
    position: "absolute",
    inset: 0,
    borderRadius: "50%",
    background: `conic-gradient(from 90deg, rgba(223,181,12,0) 6%, ${ACCENT} 94%, ${ACCENT} 100%)`,
    WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px))",
    mask: "radial-gradient(farthest-side, transparent calc(100% - 4px), #000 calc(100% - 4px))",
    animation: "vp-spin .9s linear infinite",
    filter: `drop-shadow(0 0 7px rgba(223,181,12,0.45))`,
  },
  loaderMark: {
    width: 34,
    height: 34,
    objectFit: "contain",
    animation: "vp-pulse 1.6s ease-in-out infinite",
  },
  paywall: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
    textAlign: "center",
    background: "rgba(13,0,19,0.82)",
    backdropFilter: "blur(3px)",
  },
  paywallTitle: {
    fontFamily: "Anton",
    fontSize: 26,
    color: "#FAF9FB",
    letterSpacing: 0.3,
  },
  paywallSub: {
    fontFamily: "Inter",
    fontSize: 14,
    color: "rgba(250,249,251,0.65)",
    maxWidth: 420,
    lineHeight: 1.5,
  },
  paywallBtn: {
    marginTop: 6,
    border: "none",
    cursor: "pointer",
    background: ACCENT,
    color: "#0D0013",
    fontFamily: "InterBold",
    fontSize: 13,
    letterSpacing: 1,
    padding: "12px 26px",
    borderRadius: 999,
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    padding: "14px 16px 40px",
    background: "linear-gradient(to bottom, rgba(0,0,0,0.7), rgba(0,0,0,0))",
    transition: "opacity .2s ease",
  },
  topMeta: { minWidth: 0 },
  topTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 16,
    color: "#FFFFFF",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  topSub: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    letterSpacing: 1,
    color: "rgba(255,255,255,0.6)",
    marginTop: 3,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: "32px 12px 10px",
    background: "linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0))",
    transition: "opacity .2s ease",
  },
  hidden: {
    opacity: 0,
    pointerEvents: "none",
  },
  seekTrack: {
    position: "relative",
    height: 16,
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
    margin: "0 6px",
    touchAction: "none",
  },
  seekRail: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 2,
    background: "rgba(255,255,255,0.28)",
  },
  seekBuffered: {
    position: "absolute",
    left: 0,
    height: 4,
    borderRadius: 2,
    background: "rgba(255,255,255,0.45)",
  },
  seekPlayed: {
    position: "absolute",
    left: 0,
    height: 4,
    borderRadius: 2,
    background: ACCENT,
  },
  seekKnob: {
    position: "absolute",
    width: 13,
    height: 13,
    borderRadius: 7,
    background: ACCENT,
    transform: "translateX(-50%)",
    boxShadow: "0 0 0 1px rgba(0,0,0,0.2)",
    transition: "opacity .15s ease",
  },
  controls: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  iconBtn: {
    border: "none",
    background: "transparent",
    cursor: "pointer",
    padding: 8,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    lineHeight: 0,
  },
  iconBtnActive: {
    background: "rgba(255,255,255,0.16)",
  },
  volumeGroup: {
    display: "flex",
    alignItems: "center",
  },
  volumeTrack: {
    position: "relative",
    height: 16,
    display: "flex",
    alignItems: "center",
    cursor: "pointer",
    overflow: "hidden",
    transition: "width .18s ease, opacity .18s ease",
    touchAction: "none",
  },
  volumeRail: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 2,
    background: "rgba(255,255,255,0.3)",
  },
  volumeFill: {
    position: "absolute",
    left: 0,
    height: 4,
    borderRadius: 2,
    background: "#FFFFFF",
  },
  volumeKnob: {
    position: "absolute",
    width: 11,
    height: 11,
    borderRadius: 6,
    background: "#FFFFFF",
    transform: "translateX(-50%)",
  },
  time: {
    fontFamily: "Inter",
    fontSize: 13,
    color: "#FFFFFF",
    marginLeft: 8,
    whiteSpace: "nowrap",
    fontVariantNumeric: "tabular-nums",
  },
  timeSep: {
    color: "rgba(255,255,255,0.5)",
    margin: "0 2px",
  },
  spacer: { flex: 1 },
  menuAnchor: {
    position: "relative",
    display: "inline-flex",
  },
  speedMenu: {
    position: "absolute",
    bottom: "calc(100% + 10px)",
    right: 0,
    minWidth: 148,
    background: "rgba(20,0,28,0.97)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 10,
    padding: 6,
    boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
  },
  speedMenuTitle: {
    fontFamily: "InterSemiBold",
    fontSize: 10,
    letterSpacing: 1,
    color: "rgba(255,255,255,0.45)",
    padding: "6px 10px 8px",
    textTransform: "uppercase",
  },
  speedItem: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    width: "100%",
    border: "none",
    background: "transparent",
    cursor: "pointer",
    color: "#FAF9FB",
    fontFamily: "Inter",
    fontSize: 14,
    textAlign: "left",
    padding: "8px 10px",
    borderRadius: 6,
  },
  speedBadge: {
    fontFamily: "InterSemiBold",
    fontSize: 12,
    color: "#FFFFFF",
    minWidth: 26,
    textAlign: "center",
  },
};
