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

/* ---------------------------------------------------------------------- */
/* Chromecast (Google Cast Web Sender)                                     */
/*                                                                         */
/* The Cast Web Sender SDK has no published types, so the window-level     */
/* namespaces it installs are accessed via `any`-typed handles rather than */
/* an @types dependency. `window.__onGCastApiAvailable` is the one symbol  */
/* the SDK itself expects to find, so it gets a minimal ambient decl.      */
/* ---------------------------------------------------------------------- */
declare global {
  interface Window {
    __onGCastApiAvailable?: (isAvailable: boolean) => void;
  }
}

const CAST_SENDER_SRC = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";

/* The injected script + `window.cast.framework` persist as browser globals for
   the page's lifetime — independent of React's mount cycle. `PlayerProvider`
   itself unmounts/remounts across auth transitions (e.g. sign-out → sign-in in
   the same tab, guarded by `Stack.Protected`), so the CastContext/RemotePlayer
   singletons and their listeners must be created AT MOST ONCE PER PAGE LOAD —
   not once per mount — or every remount stacks another set of listeners.
   `activeCastSink` is repointed at whichever PlayerProvider instance is
   currently mounted so singleton events always reach the live component (and
   are simply dropped while none is mounted, e.g. mid sign-out/sign-in). */
type CastModuleState = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  chrome: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cast: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  context: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  remotePlayer: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  remotePlayerController: any;
};

type CastSink = {
  setCastAvailable: (v: boolean) => void;
  setIsCasting: (v: boolean) => void;
  setPlaying: (v: boolean) => void;
  setPosition: (t: number) => void;
  setDuration: (d: number) => void;
  fallbackToLocal: (lastPosition: number) => void;
};

let castModuleState: CastModuleState | null = null;
let activeCastSink: CastSink | null = null;

/** Boots the Cast SDK singletons exactly once per page load (guarded by
 *  `castModuleState`); safe to call again from a remounted PlayerProvider —
 *  subsequent calls are no-ops that just return the existing instance. */
const ensureCastModule = (): CastModuleState | null => {
  if (castModuleState) return castModuleState;
  if (typeof window === "undefined") return null;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const castNs = (window as any).cast;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chromeNs = (window as any).chrome;
  if (!castNs?.framework || !chromeNs?.cast) return null;

  const context = castNs.framework.CastContext.getInstance();
  context.setOptions({
    receiverApplicationId: chromeNs.cast.media.DEFAULT_MEDIA_RECEIVER_APP_ID,
    autoJoinPolicy: chromeNs.cast.AutoJoinPolicy.ORIGIN_SCOPED,
  });

  context.addEventListener(
    castNs.framework.CastContextEventType.CAST_STATE_CHANGED,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (e: any) => {
      activeCastSink?.setCastAvailable(!!e.castState && e.castState !== castNs.framework.CastState.NO_DEVICES_AVAILABLE);
    },
  );

  const remotePlayer = new castNs.framework.RemotePlayer();
  const remotePlayerController = new castNs.framework.RemotePlayerController(remotePlayer);

  remotePlayerController.addEventListener(castNs.framework.RemotePlayerEventType.IS_CONNECTED_CHANGED, () => {
    const connected = !!remotePlayer.isConnected;
    activeCastSink?.setIsCasting(connected);
    if (!connected) activeCastSink?.fallbackToLocal(remotePlayer.currentTime || 0);
  });

  remotePlayerController.addEventListener(castNs.framework.RemotePlayerEventType.IS_PAUSED_CHANGED, () => {
    if (remotePlayer.isConnected) activeCastSink?.setPlaying(!remotePlayer.isPaused);
  });

  remotePlayerController.addEventListener(castNs.framework.RemotePlayerEventType.CURRENT_TIME_CHANGED, () => {
    if (remotePlayer.isConnected) activeCastSink?.setPosition(remotePlayer.currentTime || 0);
  });

  remotePlayerController.addEventListener(castNs.framework.RemotePlayerEventType.DURATION_CHANGED, () => {
    if (remotePlayer.isConnected && remotePlayer.duration) activeCastSink?.setDuration(remotePlayer.duration);
  });

  castModuleState = { chrome: chromeNs, cast: castNs, context, remotePlayer, remotePlayerController };
  return castModuleState;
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

  /* Chromecast — castAvailable/isCasting are driven by the module-level
     CastContext/RemotePlayer singleton (see `ensureCastModule` above) via
     `activeCastSink`; `startCast()` and transport mirroring read the SDK
     handles straight off `castModuleState`. */
  const [castAvailable, setCastAvailable] = useState(false);
  const [isCasting, setIsCasting] = useState(false);

  /* Safari AirPlay — driven by `webkitplaybacktargetavailabilitychanged` on
     whichever `<video>` element is currently active (see `activeEl` below). */
  const [airplayAvailable, setAirplayAvailable] = useState(false);

  const { queue, index, format, view, isPlaying, speed, volume, muted } = state;
  const current = currentEpisode(state);

  /* "Latest values" box for the mount-once Cast effect below — its event
     handlers are registered once but fire long after mount, so they read
     through this ref rather than closing over render-local `format`/`isPlaying`. */
  const castLatestRef = useRef({ format, isPlaying });
  castLatestRef.current = { format, isPlaying };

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

  /* Chromecast bootstrap. Claims `activeCastSink` for this mounted instance
     (releasing it again on unmount), injects the Cast Web Sender script
     (guarded against double-injection), and either boots the module-level
     CastContext/RemotePlayer singleton for the first time ever on this page
     (via `window.__onGCastApiAvailable`, which the SDK calls back exactly
     once) or — on a remount after the singleton already exists (e.g. a
     sign-out/sign-in cycle didn't reload the page) — reuses it directly and
     seeds this instance's state from its current live values. Either way,
     `ensureCastModule`/`castModuleState` guarantee the underlying SDK objects
     and their listeners are created at most once per page load. On non-Chrome
     browsers the SDK never calls back, so castAvailable simply stays false
     and nothing errors. */
  useEffect(() => {
    if (typeof window === "undefined") return;

    const sink: CastSink = {
      setCastAvailable,
      setIsCasting,
      setPlaying: (playing) => dispatch({ type: "SET_PLAYING", playing }),
      setPosition,
      setDuration,
      fallbackToLocal: (lastPosition) => {
        const el = castLatestRef.current.format === "video" ? videoRef.current : audioRef.current;
        if (el) {
          el.currentTime = lastPosition;
          setPosition(lastPosition);
          if (castLatestRef.current.isPlaying) el.play().catch(() => {});
        }
      },
    };
    activeCastSink = sink;

    // Remount while the module-level singleton already exists from an earlier
    // mount on this page — the SDK's one-time callback already fired, so seed
    // this instance's state from the singleton's current live values directly.
    if (castModuleState) {
      const { cast: castNs, context, remotePlayer } = castModuleState;
      const castState = context.getCastState();
      setCastAvailable(!!castState && castState !== castNs.framework.CastState.NO_DEVICES_AVAILABLE);
      const connected = !!remotePlayer.isConnected;
      setIsCasting(connected);
      if (connected) {
        setPosition(remotePlayer.currentTime || 0);
        if (remotePlayer.duration) setDuration(remotePlayer.duration);
        dispatch({ type: "SET_PLAYING", playing: !remotePlayer.isPaused });
      }
    }

    window.__onGCastApiAvailable = (isAvailable: boolean) => {
      if (!isAvailable) return;
      const mod = ensureCastModule();
      if (!mod) return;
      const castState = mod.context.getCastState();
      setCastAvailable(!!castState && castState !== mod.cast.framework.CastState.NO_DEVICES_AVAILABLE);
      setIsCasting(!!mod.remotePlayer.isConnected);
    };

    if (!document.querySelector(`script[src="${CAST_SENDER_SRC}"]`)) {
      const script = document.createElement("script");
      script.src = CAST_SENDER_SRC;
      script.async = true;
      document.head.appendChild(script);
    } else if (!castModuleState) {
      // Script tag already present but the singleton isn't booted yet (e.g. Fast
      // Refresh mid-load) — the SDK only calls __onGCastApiAvailable once per
      // page, so try booting directly instead of waiting for a callback that
      // may never (re-)fire.
      ensureCastModule();
    }

    return () => {
      if (activeCastSink === sink) activeCastSink = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Safari AirPlay availability. `webkitplaybacktargetavailabilitychanged` and
     `webkitShowPlaybackTargetPicker` are non-standard WebKit APIs (no @types
     coverage), feature-detected here so non-Safari browsers simply never see
     `airplayAvailable` flip true and never call the missing method. The
     listener follows `activeEl()` — whichever `<video>` element (audio or
     video engine) currently carries the media source — and is re-bound
     whenever `format` switches, with the previous element's listener always
     torn down first so remounts/format-switches never stack duplicates. */
  useEffect(() => {
    const el = activeEl();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const airplayEl = el as any;
    if (!airplayEl || typeof airplayEl.webkitShowPlaybackTargetPicker !== "function") {
      setAirplayAvailable(false);
      return;
    }

    const handleAvailabilityChanged = (e: Event) => {
      const availability = (e as unknown as { availability?: string }).availability;
      setAirplayAvailable(availability === "available");
    };

    airplayEl.addEventListener("webkitplaybacktargetavailabilitychanged", handleAvailabilityChanged);

    return () => {
      airplayEl.removeEventListener("webkitplaybacktargetavailabilitychanged", handleAvailabilityChanged);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format]);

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

  /* Default format when the caller doesn't force one: video whenever the
     episode has a video track — UNLESS the viewer isn't entitled to the video
     (not a member, on a premium-video episode) but IS entitled to the audio
     (e.g. `audio_free_video_premium`). That combination should land on the
     free audio instead of routing a non-member straight into the paywall. */
  const defaultFormat = (episode: Episode): Format => {
    if (!hasVideoFormat(episode)) return "audio";
    const videoEntitled = canPlayFormat(episode, "video", isMember);
    const audioEntitled = canPlayFormat(episode, "audio", isMember);
    if (!videoEntitled && audioEntitled) return "audio";
    return "video";
  };

  const load = (episode: Episode, opts: LoadOptions = {}) => {
    const q = opts.queue ?? [episode];
    let i = opts.index ?? q.findIndex((e) => e.id === episode.id);
    if (i < 0) i = 0;
    const fmt: Format = opts.format ?? defaultFormat(episode);
    dispatch({ type: "LOAD", queue: q, index: i, format: fmt, autoPlay: opts.autoPlay });
  };

  const play = () => {
    if (previewEnded) {
      onUpgrade();
      return;
    }
    if (isCasting && castModuleState?.remotePlayerController) {
      if (castModuleState.remotePlayer?.isPaused) castModuleState.remotePlayerController.playOrPause();
      return;
    }
    activeEl()
      ?.play()
      .catch(() => {});
  };

  const pause = () => {
    if (isCasting && castModuleState?.remotePlayerController) {
      if (castModuleState.remotePlayer && !castModuleState.remotePlayer.isPaused) castModuleState.remotePlayerController.playOrPause();
      return;
    }
    activeEl()?.pause();
  };

  const toggle = () => {
    if (previewEnded) {
      onUpgrade();
      return;
    }
    if (isCasting && castModuleState?.remotePlayerController) {
      castModuleState.remotePlayerController.playOrPause();
      return;
    }
    const el = activeEl();
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const seek = (t: number) => {
    if (!current) return;

    if (isCasting && castModuleState?.remotePlayerController && castModuleState.remotePlayer) {
      const rp = castModuleState.remotePlayer;
      const max = previewMode ? previewSeconds : rp.duration || duration || t;
      const clamped = Math.max(0, Math.min(t, max));
      rp.currentTime = clamped;
      castModuleState.remotePlayerController.seek();
      setPosition(clamped);
      if (previewMode && clamped < previewSeconds) setPreviewEnded(false);
      reduxDispatch(mediaPlayerActions.setCurrentTime(clamped));
      return;
    }

    const el = activeEl();
    if (!el) return;
    const max = previewMode ? previewSeconds : el.duration || duration || t;
    const clamped = Math.max(0, Math.min(t, max));
    el.currentTime = clamped;
    setPosition(clamped);
    if (previewMode && clamped < previewSeconds) setPreviewEnded(false);
    reduxDispatch(mediaPlayerActions.setCurrentTime(clamped));
  };

  const skip = (delta: number) => {
    if (isCasting && castModuleState?.remotePlayer) {
      seek((castModuleState.remotePlayer.currentTime ?? position) + delta);
      return;
    }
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

  /**
   * Requests (or reuses) a Cast session and loads the currently-playing `src`
   * onto it — same Mux HLS URL (with signed token when premium) the local
   * `<video>` element uses; the receiver fetches it directly. Once loaded, the
   * local element is paused so audio doesn't double up; transport mirroring
   * from that point on happens via the RemotePlayer(Controller) event
   * listeners wired in the bootstrap effect above.
   */
  const startCast = () => {
    const mod = castModuleState;
    if (!mod || !current || !src) return;
    const { chrome: chromeNs, context } = mod;

    const loadOntoSession = (session: unknown) => {
      if (!session) return;

      const mediaInfo = new chromeNs.cast.media.MediaInfo(src, "application/vnd.apple.mpegurl");
      mediaInfo.streamType = chromeNs.cast.media.StreamType.BUFFERED;

      const metadata = new chromeNs.cast.media.GenericMediaMetadata();
      metadata.title = current.title;
      if (current.collection) metadata.subtitle = current.collection;
      if (current.image) metadata.images = [new chromeNs.cast.Image(current.image)];
      mediaInfo.metadata = metadata;

      const request = new chromeNs.cast.media.LoadRequest(mediaInfo);
      request.currentTime = position;
      request.autoplay = isPlaying;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (session as any).loadMedia(request).then(
        () => activeEl()?.pause(),
        () => {
          // Load failed — leave local playback untouched.
        },
      );
    };

    const existingSession = context.getCurrentSession();
    if (existingSession) loadOntoSession(existingSession);
    else
      context
        .requestSession()
        .then(loadOntoSession)
        .catch(() => {});
  };

  /** Opens Safari's native AirPlay picker for whichever `<video>` element is
   *  currently active. No-op (feature-detected) outside Safari. */
  const showAirPlay = () => {
    const el = activeEl();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const airplayEl = el as any;
    if (airplayEl && typeof airplayEl.webkitShowPlaybackTargetPicker === "function") {
      airplayEl.webkitShowPlaybackTargetPicker();
    }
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
    castAvailable,
    isCasting,
    airplayAvailable,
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
    startCast,
    showAirPlay,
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
