import Hls from "hls.js";
import { CSSProperties, ReactNode, SyntheticEvent, useEffect, useReducer, useRef, useState } from "react";
import { useDispatch } from "@/redux";
import { mediaPlayerActions, PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import { RootState, store } from "@/redux/store";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import type { Episode } from "@/types/Content";
import { canPlayFormat } from "@/utils/episodeAccess";
import { getPlaybackUrl, requiresSignedToken } from "@/utils/getPlaybackUri";
import { videoHlsConfig } from "@/utils/hlsConfig";
import { useIsMember } from "@/utils/useUserProfile";
import { FullNowPlaying } from "./FullNowPlaying.web";
import { MiniBar } from "./MiniBar.web";
import { currentEpisode, initialPlayerState, playerReducer } from "./playerReducer";
import type { Format } from "./playerReducer";
import { PlayerContext } from "./usePlayer";
import type { LoadOptions, PlayerApi } from "./usePlayer";

/** An episode plays its video pane when it has a video-capable playback id. */
const hasVideoFormat = (episode: Episode) => episode.content_type === "Video" || !!episode.video_playback_id;

/** Both engines are `<video>` elements — audio uses one with no visible pane so
 *  Safari AirPlay works for audio too. Always mounted, never remounted. */
const hiddenElStyle: CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  width: 0,
  height: 0,
  opacity: 0,
  pointerEvents: "none",
};

const theaterVideoStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  width: "100vw",
  height: "100vh",
  background: "#000",
  objectFit: "contain",
  zIndex: 1500,
};

/**
 * The unified web podcast/video player engine. Owns the two stable `<video>`
 * elements (audio + video engines), the entitlement/preview branching, HLS
 * attach lifecycle, and the `PlayerApi` surface consumed by `MiniBar` and
 * `FullNowPlaying`. Ported from `useMediaPlayer.web.tsx` (`WebPlayerBar`) and
 * `PodcastAudioPlayer.web.tsx` — same token/preview/HLS logic, generalized to a
 * queue + two-view (mini/full) model instead of one dock.
 */
export const PlayerProvider = ({ children }: { children: ReactNode }) => {
  const reduxDispatch = useDispatch();
  const isMember = useIsMember();
  const subscribe = useSubscribe();

  const audioRef = useRef<HTMLVideoElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const readyFiredRef = useRef(false);

  const [state, dispatch] = useReducer(playerReducer, initialPlayerState);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);
  const [token, setToken] = useState<string | undefined>();

  const { queue, index, format, view, isPlaying, speed, volume, muted } = state;
  const current = currentEpisode(state);

  const activeEl = () => (format === "video" ? videoRef.current : audioRef.current);

  /* Entitlement + preview branching (per current episode+format). Preview fields
     are read defensively — the DB migration + type regen are pending, so they may
     be undefined; defaulting to 0 means "no preview" (hard-lock), the intended
     day-one behaviour). */
  const entitled = current ? canPlayFormat(current, format, isMember) : false;
  const previewSeconds = current ? ((current as unknown as { preview_seconds?: number }).preview_seconds ?? 0) : 0;
  const previewPlaybackId = current ? ((current as unknown as { preview_playback_id?: string | null }).preview_playback_id ?? null) : null;
  const previewMode = !entitled && previewSeconds > 0 && !!previewPlaybackId;
  const hasNext = index >= 0 && index < queue.length - 1;
  const hasPrev = index > 0;
  const seekMax = previewMode ? previewSeconds : duration || 0;

  /* One-time hydration: the mediaPlayer slice persists `speed` across sessions
     (redux-persist has already rehydrated by the time PersistGate lets us mount). */
  useEffect(() => {
    const persisted = (store.getState() as RootState).mediaPlayer?.speed;
    if (Number.isFinite(persisted) && persisted > 0 && persisted !== initialPlayerState.speed) {
      dispatch({ type: "SET_SPEED", speed: persisted });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Mint a signed Mux token for entitled premium content before building the URL. */
  useEffect(() => {
    let cancelled = false;
    if (current && entitled && requiresSignedToken(current, format === "video")) {
      getPlaybackToken(current.id, format).then((t) => {
        if (!cancelled) setToken(t ?? undefined);
      });
    } else {
      setToken(undefined);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, format, entitled]);

  const src: string | null = !current
    ? null
    : entitled
      ? getPlaybackUrl(current, format === "video", token) || null
      : previewMode
        ? `https://stream.mux.com/${previewPlaybackId}.m3u8`
        : null;

  /* Reset transient element state per new track/format. When there's no src and
     no preview available, resolve straight to the paywall (previewEnded doubles
     as the "show upgrade CTA" signal whether the preview clip actually ended or
     the episode was hard-locked from the start). */
  useEffect(() => {
    setPosition(0);
    setDuration(0);
    setBuffered(0);
    setPreviewEnded(!!current && !entitled && !previewMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, format, entitled, previewMode]);

  /* Sync the loaded episode into the shared mediaPlayer slice — resume-position
     persistence keys off `state.media.id` there. */
  useEffect(() => {
    if (current) reduxDispatch(mediaPlayerActions.load(current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  /* Apply playback rate to whichever element is active. */
  useEffect(() => {
    const el = activeEl();
    if (el && Number.isFinite(speed) && speed > 0) el.playbackRate = speed;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speed, current?.id, format]);

  /* Apply volume/mute to whichever element is active. */
  useEffect(() => {
    const el = activeEl();
    if (el) {
      el.volume = volume;
      el.muted = muted || volume === 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volume, muted, current?.id, format]);

  /* Attach (or detach) the HLS source on the active element. Hls.isSupported()
     first, native canPlayType fallback for Safari — same order as WebPlayerBar. */
  useEffect(() => {
    readyFiredRef.current = false;
    const el = format === "video" ? videoRef.current : audioRef.current;
    if (!el) return;

    if (!current || !src) {
      el.pause();
      el.removeAttribute("src");
      el.load();
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    const handleReady = () => {
      if (readyFiredRef.current) return;
      readyFiredRef.current = true;
      setIsLoading(false);
      setDuration(el.duration || 0);

      const resumeAt = (store.getState() as RootState).mediaPlayer.currentTime[current.id];
      if (typeof resumeAt === "number" && resumeAt > 0) {
        const clamped = previewMode ? Math.min(resumeAt, previewSeconds) : resumeAt;
        el.currentTime = clamped;
        setPosition(clamped);
      }
      if (isPlaying) el.play().catch(() => {});
    };

    if (Hls.isSupported()) {
      // Chrome/Firefox/etc. can't demux HLS in <video> even though
      // canPlayType("application/vnd.apple.mpegurl") returns "maybe" — use hls.js via MSE.
      const hls = new Hls(videoHlsConfig);
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(el);
      hls.on(Hls.Events.MANIFEST_PARSED, handleReady);
    } else if (el.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari plays HLS natively (Hls.isSupported() is false there).
      el.src = src;
      el.addEventListener("loadedmetadata", handleReady, { once: true });
    } else {
      setIsLoading(false);
    }

    return () => {
      el.removeEventListener("loadedmetadata", handleReady);
      hlsRef.current?.destroy();
      hlsRef.current = null;
      el.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, format, src]);

  /* ---------------------------------------------------------------------- */
  /* Actions                                                                  */
  /* ---------------------------------------------------------------------- */

  const onUpgrade = () => subscribe({ source: "player" });

  const load = (episode: Episode, opts: LoadOptions = {}) => {
    const q = opts.queue ?? [episode];
    let i = opts.index ?? q.findIndex((e) => e.id === episode.id);
    if (i < 0) i = 0;
    const fmt: Format = opts.format ?? (hasVideoFormat(episode) ? "video" : "audio");
    dispatch({ type: "LOAD", queue: q, index: i, format: fmt, autoPlay: opts.autoPlay });
  };

  const play = () => {
    if (previewEnded) {
      onUpgrade();
      return;
    }
    activeEl()?.play().catch(() => {});
  };

  const pause = () => activeEl()?.pause();

  const toggle = () => {
    if (previewEnded) {
      onUpgrade();
      return;
    }
    const el = activeEl();
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const seek = (t: number) => {
    const el = activeEl();
    if (!el || !current) return;
    const max = previewMode ? previewSeconds : el.duration || duration || t;
    const clamped = Math.max(0, Math.min(t, max));
    el.currentTime = clamped;
    setPosition(clamped);
    if (previewMode && clamped < previewSeconds) setPreviewEnded(false);
    reduxDispatch(mediaPlayerActions.setCurrentTime(clamped));
  };

  const skip = (delta: number) => {
    const el = activeEl();
    seek((el?.currentTime ?? position) + delta);
  };

  const next = () => dispatch({ type: "NEXT" });
  const prev = () => dispatch({ type: "PREV" });

  const setSpeed = (s: number) => {
    dispatch({ type: "SET_SPEED", speed: s });
    reduxDispatch(mediaPlayerActions.setSpeed(s));
  };

  const cycleSpeed = () => {
    const speeds = PLAYBACK_SPEEDS as readonly number[];
    const i = speeds.indexOf(speed);
    setSpeed(speeds[(i + 1) % speeds.length]);
  };

  const setVolume = (v: number) => dispatch({ type: "SET_VOLUME", volume: v });
  const toggleMute = () => dispatch({ type: "TOGGLE_MUTE" });

  const expand = () => dispatch({ type: "EXPAND" });
  const collapse = () => dispatch({ type: "COLLAPSE" });

  const stop = () => {
    const el = activeEl();
    if (el) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
    dispatch({ type: "STOP" });
    reduxDispatch(mediaPlayerActions.stop());
  };

  /* ---------------------------------------------------------------------- */
  /* Shared element event wiring — only the active element ever carries a     */
  /* source, so it's safe to bind the same handlers to both engines.          */
  /* ---------------------------------------------------------------------- */

  const handlePlaying = () => {
    setIsLoading(false);
    dispatch({ type: "SET_PLAYING", playing: true });
  };
  const handlePause = () => dispatch({ type: "SET_PLAYING", playing: false });
  const handleWaiting = () => setIsLoading(true);
  const handleCanPlay = () => setIsLoading(false);
  const handleDurationChange = (e: SyntheticEvent<HTMLVideoElement>) => setDuration(e.currentTarget.duration || 0);
  const handleProgress = (e: SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    if (v.buffered.length) setBuffered(v.buffered.end(v.buffered.length - 1));
  };
  const handleTimeUpdate = (e: SyntheticEvent<HTMLVideoElement>) => {
    const el = e.currentTarget;
    const t = el.currentTime;
    if (previewMode && t >= previewSeconds) {
      el.pause();
      el.currentTime = previewSeconds;
      setPosition(previewSeconds);
      setPreviewEnded(true);
      dispatch({ type: "SET_PLAYING", playing: false });
      return;
    }
    setPosition(t);
    if (current) reduxDispatch(mediaPlayerActions.setCurrentTime(t));
  };
  const handleEnded = () => next();

  const showVideoTheater = view === "full" && format === "video";

  const value: PlayerApi = {
    current,
    format,
    view,
    isPlaying,
    isLoading,
    hasNext,
    hasPrev,
    position,
    duration,
    buffered,
    seekMax,
    previewEnded,
    speed,
    volume,
    muted,
    castAvailable: false,
    isCasting: false,
    airplayAvailable: false,
    load,
    toggle,
    play,
    pause,
    seek,
    skip,
    next,
    prev,
    setSpeed,
    cycleSpeed,
    setVolume,
    toggleMute,
    expand,
    collapse,
    stop,
    startCast: () => {},
    showAirPlay: () => {},
    onUpgrade,
  };

  return (
    <PlayerContext.Provider value={value}>
      {children}

      {/* Audio engine — a hidden <video> so Safari AirPlay works for audio too. */}
      <video
        ref={audioRef}
        playsInline
        style={hiddenElStyle}
        onPlaying={handlePlaying}
        onPause={handlePause}
        onWaiting={handleWaiting}
        onCanPlay={handleCanPlay}
        onDurationChange={handleDurationChange}
        onProgress={handleProgress}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
      />

      {/* Video engine — filled into the full-screen theater only while
          view === "full" && format === "video"; hidden (but never unmounted)
          otherwise so playback survives collapsing back to the mini bar. */}
      <video
        ref={videoRef}
        playsInline
        poster={current?.image ?? undefined}
        style={showVideoTheater ? theaterVideoStyle : hiddenElStyle}
        onClick={format === "video" ? toggle : undefined}
        onPlaying={handlePlaying}
        onPause={handlePause}
        onWaiting={handleWaiting}
        onCanPlay={handleCanPlay}
        onDurationChange={handleDurationChange}
        onProgress={handleProgress}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
      />

      <MiniBar />
      <FullNowPlaying />
    </PlayerContext.Provider>
  );
};
