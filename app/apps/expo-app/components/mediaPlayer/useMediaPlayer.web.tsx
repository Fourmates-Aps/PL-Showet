import { useDispatch, useSelector } from "@/redux";
import { mediaPlayerActions, mediaPlayerSelectors, PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import { RootState, store } from "@/redux/store";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { track } from "@/tracking";
import { requiresSignedToken, resolvePlayback } from "@/utils/getPlaybackUri";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { videoHlsConfig } from "@/utils/hlsConfig";
import { isAppleSafari } from "@/utils/isAppleSafari";
import { resumePositionFor } from "@/utils/playbackPosition";
import { useIsMember } from "@/utils/useUserProfile";
import { useUserProfileId } from "@/api/profile";
import { showToast } from "@/components/Toast";
import { buildMuxData } from "./muxData";
import mux from "mux-embed";
import Hls from "hls.js";
import {
  IconChevronDown,
  IconLock,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconRewindBackward15,
  IconRewindForward15,
  IconVolume,
  IconVolume2,
  IconVolume3,
  IconX,
} from "@tabler/icons-react-native";
import { router } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import type { Content } from "../content/types";
import { episodeImage } from "@/utils/muxImage";

export type MediaType = "Audio" | "Video";

/** Below this width the single control row can't fit; the dock stacks instead. */
const NARROW_BP = 720;

/**
 * Platform font families (weights are baked into the family, like the RN theme).
 * The dock is raw DOM, so text needs an explicit family or the browser falls back
 * to its default sans — which is what made the dock text look off-platform.
 */
const FONT = "Inter";
const FONT_SEMIBOLD = "InterSemiBold";
const FONT_BOLD = "InterBold";

/**
 * At/above this width the app shows the persistent left sidebar (see
 * (tabs)/_layout.web.tsx). The dock indents by the sidebar width so it never
 * paints over the sidebar's bottom buttons. Below it the sidebar is an off-canvas
 * drawer, so the dock spans full width.
 */
const SIDEBAR_BP = 900;
const SIDEBAR_W = 256;

/** Non-members hear the first {@link PREVIEW_SECONDS}s of premium audio, then hit
 *  the paywall — same UX as the public site. Client-side cap (see the preview
 *  enforcement note in api/content.ts). */
const PREVIEW_SECONDS = 30;

/** Optional playback context: autoplay flag + the list to queue up after this item. */
type LoadOptions = { autoPlay?: boolean; queue?: Content[]; index?: number; expand?: boolean; audioOnly?: boolean };

type MediaPlayerContextType = {
  bottomSheetRef: null;
  Chromecast: {
    device: null;
    devices: readonly never[];
    state: null;
    isCasting: false;
    isConnecting: false;
    hasDevices: false;
    connectingDeviceId: null;
    startCasting: () => void;
    stopCasting: () => void;
  };
  collapse: () => void;
  currentTimeRef: React.RefObject<number>;
  enterFullscreen: () => void;
  expand: () => void;
  load: (media: Content, options?: LoadOptions) => void;
  isLoading: boolean;
  isFullscreen: boolean;
  isOpen: boolean;
  isPeeking: boolean;
  isPlaying: boolean;
  isSeekingRef: React.RefObject<boolean>;
  isVideo: boolean;
  /** True when the current episode's video track can't play yet (Mux still
   *  processing → 412 "Playback ID not ready", or a fatal load error) and the
   *  player has fallen back to its audio track. */
  videoUnavailable: boolean;
  prefersContentType: MediaType;
  onChangeIndex: (index: number) => void;
  pause: () => void;
  play: () => void;
  props: Record<string, never>;
  seek: (time?: number) => void;
  setCurrentTime: (time: number) => void;
  setPrefersContentType: (type: MediaType) => void;
  shouldPlayOnLoadRef: React.RefObject<boolean>;
  speed: number;
  setSpeed: (speed: number) => void;
  setSleepTimer: (minutes: number) => void;
  stop: () => void;
  togglePlay: () => void;
  videoRef: null;
};

const noopChromecast = {
  device: null,
  devices: [],
  state: null,
  isCasting: false,
  isConnecting: false,
  hasDevices: false,
  connectingDeviceId: null,
  startCasting: () => {},
  stopCasting: () => {},
} as const;

export const MediaPlayerContext = createContext<MediaPlayerContextType>({
  bottomSheetRef: null,
  Chromecast: noopChromecast,
  collapse: () => {},
  currentTimeRef: { current: 0 },
  enterFullscreen: () => {},
  expand: () => {},
  load: () => {},
  isLoading: false,
  isFullscreen: false,
  isOpen: false,
  isPeeking: false,
  isPlaying: false,
  isSeekingRef: { current: false },
  isVideo: false,
  videoUnavailable: false,
  prefersContentType: "Audio",
  onChangeIndex: () => {},
  pause: () => {},
  play: () => {},
  props: {},
  seek: () => {},
  setCurrentTime: () => {},
  setPrefersContentType: () => {},
  shouldPlayOnLoadRef: { current: false },
  speed: 1,
  setSpeed: () => {},
  setSleepTimer: () => {},
  stop: () => {},
  togglePlay: () => {},
  videoRef: null,
});

export const useMediaPlayer = () => useContext(MediaPlayerContext);

export const MediaPlayerProvider = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useDispatch();
  const mediaElementRef = useRef<HTMLVideoElement>(null);
  const currentTimeRef = useRef(0);
  const isSeekingRef = useRef(false);
  const shouldPlayOnLoadRef = useRef(true);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  // Full-screen "Afspiller nu" view. Lives here (not in the bar) so `load({expand})`
  // and ESC/stop can drive it, and so it survives across route changes.
  const [expanded, setExpanded] = useState(false);
  // Force the audio track even for video-typed episodes — the podcast dock plays
  // audio (set via load({ audioOnly: true }) from the episode page).
  const [audioOnly, setAudioOnly] = useState(false);
  // Background fallback: when the tab/screen goes to the background we drop the
  // current VIDEO to its audio track so playback survives with the screen off —
  // iOS pauses an inline <video> on lock, but audio keeps playing. Reverts to
  // video when the app returns to the foreground.
  const [backgroundAudio, setBackgroundAudio] = useState(false);
  // The user's play/pause intent, independent of the element's transient paused
  // state. iOS auto-pauses on lock without changing intent, so the background
  // switch keys off this rather than el.paused (which races the lock event).
  const intendPlayingRef = useRef(false);
  // Playback position captured at the instant of a source swap (video⇄audio), so
  // the new source resumes from exactly there. We can't read it from redux at
  // that point: swapping el.src resets the element to 0 and fires a timeupdate(0)
  // that overwrites the stored position before onReady runs. Set just before the
  // swap; consumed (and cleared) by onReady.
  const pendingResumeRef = useRef<number | null>(null);
  const [prefersContentType, setPrefersContentTypeState] = useState<MediaType>("Audio");
  // Set to the current episode id when its video track fails to load (e.g. Mux is
  // still processing → 412 "Playback ID not ready"). Scoped to the id so it clears
  // itself when a different episode loads; forces the audio track in the meantime.
  const [videoUnavailableId, setVideoUnavailableId] = useState<number | null>(null);

  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying);
  const speed = useSelector(mediaPlayerSelectors.selectSpeed);
  const setSpeed = useCallback((value: number) => dispatch(mediaPlayerActions.setSpeed(value)), [dispatch]);
  // audioOnly forces the audio track only while DOCKED (not expanded) and only when
  // the episode has an audio track — so a video episode plays fullscreen video when
  // expanded, and its podcast audio in the dock when minimized.
  const forceAudio = audioOnly && !!media?.playback_id && !expanded;
  const hasVideoTrack = media?.content_type === "Video" || !!media?.video_playback_id;
  // Members (or free video) may watch; premium video falls back to audio for non-members.
  const canWatchVideo = isMember || !media?.video_premium;
  // The video track for THIS episode couldn't load (Mux not-ready / fatal error) →
  // treat the episode as audio-only until a different one loads.
  const videoUnavailable = !!media && videoUnavailableId === media.id;
  // Expanded on the episode page (audioOnly) shows the video whenever the episode has
  // one; docked it's audio. Other flows keep the content-type / preference behaviour.
  const isVideo =
    !backgroundAudio &&
    !forceAudio &&
    !videoUnavailable &&
    ((audioOnly && expanded && hasVideoTrack && canWatchVideo) ||
      media?.content_type === "Video" ||
      (prefersContentType === "Video" && !!media?.video_playback_id));

  /* Per-episode video paywall: audio is free, video is members-only when video_premium. */
  const setPrefersContentType = useCallback(
    (type: MediaType) => {
      if (type === "Video" && media?.video_premium && !isMember) {
        subscribe({ source: "media_player" });
        return;
      }
      setPrefersContentTypeState(type);
    },
    [media, isMember, subscribe],
  );

  const setCurrentTime = useCallback(
    (time: number) => {
      dispatch(mediaPlayerActions.setCurrentTime(time));
      currentTimeRef.current = time;
    },
    [dispatch],
  );

  const play = useCallback(() => {
    intendPlayingRef.current = true;
    setIsOpen(true);
    void mediaElementRef.current?.play().catch(() => {
      /* Autoplay can be blocked before a user gesture — ignore. */
    });
  }, []);

  const pause = useCallback(() => {
    intendPlayingRef.current = false;
    mediaElementRef.current?.pause();
  }, []);

  const stop = useCallback(() => {
    intendPlayingRef.current = false;
    pendingResumeRef.current = null;
    const el = mediaElementRef.current;
    if (el) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
    setIsPlaying(false);
    setIsOpen(false);
    setExpanded(false);
    setBackgroundAudio(false);
    dispatch(mediaPlayerActions.stop());
  }, [dispatch]);

  const togglePlay = useCallback(() => {
    if (mediaElementRef.current?.paused === false) {
      pause();
    } else {
      play();
    }
  }, [pause, play]);

  const seek = useCallback(
    (time?: number) => {
      if (typeof time !== "number" || Number.isNaN(time)) return;
      if (mediaElementRef.current) mediaElementRef.current.currentTime = time;
      setCurrentTime(time);
    },
    [setCurrentTime],
  );

  const load = useCallback(
    (next: Content, options?: LoadOptions) => {
      const autoPlay = options?.autoPlay ?? true;
      // Premium audio loads for non-members as a 30s preview (the docked bar caps
      // it and surfaces the paywall). Premium video still routes straight to the
      // paywall here — its preview lives in the fullscreen video overlay.
      // audioOnly plays the podcast's audio track, so it's never a video paywall —
      // premium episodes fall back to the normal 30s audio preview for non-members.
      const isVideoContent = !options?.audioOnly && (next.content_type === "Video" || !!next.video_playback_id);
      const blockAsVideoPaywall = next.premium && !isMember && isVideoContent;
      const isPreview = next.premium && !isMember;

      track("CONTENT_PLAY_ATTEMPT", { success: !blockAsVideoPaywall, preview: isPreview, ...next });

      if (blockAsVideoPaywall) {
        subscribe({ source: "media_player" });
        return;
      }

      shouldPlayOnLoadRef.current = autoPlay;
      dispatch(mediaPlayerActions.load(next));
      /* Populate the autoplay queue from the list the item was played from. */
      if (options?.queue) {
        const index = options.index ?? options.queue.findIndex((q) => q.id === next.id);
        dispatch(mediaPlayerActions.setQueue({ queue: options.queue, index: index < 0 ? 0 : index }));
      }
      setIsOpen(true);
      if (options?.expand) setExpanded(true);
      setAudioOnly(!!options?.audioOnly);
      setBackgroundAudio(false);
      setVideoUnavailableId(null);
      pendingResumeRef.current = null;
    },
    [dispatch, isMember, subscribe],
  );

  const sleepTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setSleepTimer = useCallback(
    (minutes: number) => {
      if (sleepTimeoutRef.current) {
        clearTimeout(sleepTimeoutRef.current);
        sleepTimeoutRef.current = null;
      }
      if (minutes > 0) {
        sleepTimeoutRef.current = setTimeout(() => {
          pause();
          sleepTimeoutRef.current = null;
        }, minutes * 60_000);
      }
    },
    [pause],
  );
  useEffect(
    () => () => {
      if (sleepTimeoutRef.current) clearTimeout(sleepTimeoutRef.current);
    },
    [],
  );

  const playNext = useCallback(() => {
    const { queue, queueIndex } = (store.getState() as RootState).mediaPlayer;
    const next = queue[queueIndex + 1];
    if (next) {
      dispatch(mediaPlayerActions.setQueueIndex(queueIndex + 1));
      load(next);
    } else {
      stop();
    }
  }, [dispatch, load, stop]);

  const cycleSpeed = useCallback(() => {
    const i = PLAYBACK_SPEEDS.indexOf(speed as (typeof PLAYBACK_SPEEDS)[number]);
    setSpeed(PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length]);
  }, [speed, setSpeed]);

  const noop = useCallback(() => {}, []);

  /* Global keyboard controls while a podcast is loaded — works both docked and
     full-screen, and for audio- and video-podcasts alike (they share one media
     element):
        ← / →  seek ∓5s          ↑ / ↓  volume ±10%
        Space  play / pause       Esc    collapse the full-screen view to the dock
     Ignored while typing in a field or with a modifier held, so it never clobbers
     browser shortcuts or the search box. */
  useEffect(() => {
    if (typeof document === "undefined" || !media) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      const tag = active?.tagName;
      // Don't hijack keys while the user types or drags the seek slider.
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || active?.isContentEditable) return;
      const el = mediaElementRef.current;
      switch (e.key) {
        case " ":
        case "Spacebar":
          // Let a focused button/link handle its own Space activation.
          if (tag === "BUTTON" || tag === "A") return;
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowRight":
          if (!el) return;
          e.preventDefault();
          seek(Math.min(el.currentTime + 5, Number.isFinite(el.duration) ? el.duration : el.currentTime + 5));
          break;
        case "ArrowLeft":
          if (!el) return;
          e.preventDefault();
          seek(Math.max(el.currentTime - 5, 0));
          break;
        case "ArrowUp":
          if (!el) return;
          e.preventDefault();
          el.muted = false;
          el.volume = Math.min(el.volume + 0.1, 1);
          break;
        case "ArrowDown":
          if (!el) return;
          e.preventDefault();
          el.volume = Math.max(el.volume - 0.1, 0);
          break;
        case "Escape":
          // Collapse the full-screen view to the dock and return to /podcasts —
          // the episode route renders blank behind the dock, so leaving the user
          // there looks broken. Mirrors the ⌄ minimize button. When only docked,
          // leave Esc for the drawer/modals.
          if (expanded) {
            e.preventDefault();
            setExpanded(false);
            router.push("/podcasts");
          }
          break;
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [media, expanded, togglePlay, seek, setExpanded]);

  /* Auto "switch to audio" for background playback. On touch devices the OS
     pauses an inline <video> when the screen locks or the tab is hidden (iOS in
     particular), which kills playback. When that happens while a video is
     playing and the episode has an audio track, drop to the audio source so the
     sound keeps going in the background; restore the video when the app comes
     back to the foreground. Desktop browsers keep background video playing, so
     we skip the swap there (it would needlessly reload on every tab switch).
     Note: iOS blocks starting playback while hidden, so on a hard lock this
     converts to audio that resumes on return/tap rather than seamlessly — an
     OS limit, not a bug. */
  useEffect(() => {
    if (typeof document === "undefined") return;
    const isTouch = typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
    if (!isTouch) return;
    const onVisibility = () => {
      const el = mediaElementRef.current;
      if (document.hidden) {
        // Entering the background while watching a video with an audio track —
        // fall back to audio. Keyed off play intent so locking a *paused* video
        // doesn't spuriously start audio.
        if (isVideo && !!media?.playback_id && intendPlayingRef.current) {
          // Capture the exact position now, before the swap resets the element.
          if (el && el.currentTime > 0) pendingResumeRef.current = el.currentTime;
          shouldPlayOnLoadRef.current = true;
          setBackgroundAudio(true);
        }
      } else if (backgroundAudio) {
        // Back in the foreground — restore the video from the same spot the audio
        // reached, resuming only if the user hadn't paused while backgrounded.
        if (el && el.currentTime > 0) pendingResumeRef.current = el.currentTime;
        shouldPlayOnLoadRef.current = intendPlayingRef.current;
        setBackgroundAudio(false);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [isVideo, backgroundAudio, media?.playback_id]);

  return (
    <MediaPlayerContext.Provider
      value={{
        bottomSheetRef: null,
        Chromecast: noopChromecast,
        collapse: () => setIsOpen(false),
        currentTimeRef,
        enterFullscreen: () => mediaElementRef.current?.requestFullscreen?.(),
        expand: () => setIsOpen(true),
        load,
        isLoading,
        isFullscreen: false,
        isOpen,
        isPeeking: false,
        isPlaying,
        isSeekingRef,
        isVideo,
        videoUnavailable,
        onChangeIndex: noop,
        pause,
        play,
        prefersContentType,
        props: {},
        seek,
        setCurrentTime,
        setPrefersContentType,
        setSleepTimer,
        shouldPlayOnLoadRef,
        speed,
        setSpeed,
        stop,
        togglePlay,
        videoRef: null,
      }}
    >
      {children}
      <WebPlayerBar
        mediaElementRef={mediaElementRef}
        pendingResumeRef={pendingResumeRef}
        media={media}
        expanded={expanded}
        setExpanded={setExpanded}
        isVideo={isVideo}
        videoUnavailable={videoUnavailable}
        onVideoUnavailable={() => {
          if (media) setVideoUnavailableId(media.id);
        }}
        onRetryVideo={() => setVideoUnavailableId(null)}
        isMember={isMember}
        onUpgrade={() => subscribe({ source: "media_player" })}
        isOpen={isOpen}
        isPlaying={isPlaying}
        isLoading={isLoading}
        setIsPlaying={setIsPlaying}
        setIsLoading={setIsLoading}
        setCurrentTime={setCurrentTime}
        onTogglePlay={togglePlay}
        onSeek={seek}
        onStop={stop}
        onEnded={playNext}
        speed={speed}
        onCycleSpeed={cycleSpeed}
        onReady={() => {
          const state = store.getState() as RootState;
          const id = state.mediaPlayer.media?.id;
          // A live source swap (video⇄audio) carries its position in the ref; a
          // fresh load falls back to the persisted position. The ref wins because
          // the swap corrupts the stored value to 0 (see pendingResumeRef).
          const pending = pendingResumeRef.current;
          pendingResumeRef.current = null;
          /* A swap resumes exactly, with no "is this worth resuming?" test: the
             listener never left, they changed track. Only a fresh load applies
             the shared rules, so an episode barely started, or already at its
             outro, opens from the beginning instead. */
          const stored = id ? state.mediaPlayer.currentTime[id] : undefined;
          const resumeAt =
            typeof pending === "number" && pending > 0
              ? pending
              : resumePositionFor(stored, mediaElementRef.current?.duration);
          if (typeof resumeAt === "number" && resumeAt > 0) seek(resumeAt);
          if (shouldPlayOnLoadRef.current) play();
        }}
      />
    </MediaPlayerContext.Provider>
  );
};

/* -------------------------------------------------------------------------- */
/* Docked player bar (web-only DOM UI)                                         */
/* -------------------------------------------------------------------------- */

interface WebPlayerBarProps {
  mediaElementRef: React.RefObject<HTMLVideoElement | null>;
  // Position carried across a same-episode source swap (video⇄audio). Populated
  // by the HLS re-attach effect before el.src resets, consumed by onReady.
  pendingResumeRef: React.RefObject<number | null>;
  media: Content | null;
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  isVideo: boolean;
  /** The episode's video track has fallen back to audio (Mux not ready / load error). */
  videoUnavailable: boolean;
  /** Report that the video track failed to load, so the provider switches to audio. */
  onVideoUnavailable: () => void;
  /** Clear the video-unavailable flag to retry the video track. */
  onRetryVideo: () => void;
  isMember: boolean;
  onUpgrade: () => void;
  isOpen: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  setIsPlaying: (v: boolean) => void;
  setIsLoading: (v: boolean) => void;
  setCurrentTime: (v: number) => void;
  onTogglePlay: () => void;
  onSeek: (time?: number) => void;
  onStop: () => void;
  onEnded: () => void;
  speed: number;
  onCycleSpeed: () => void;
  onReady: () => void;
}

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = s.toString().padStart(2, "0");
  // h:mm:ss once we cross an hour (e.g. 1:12:43); m:ss below it (e.g. 4:07).
  return h > 0 ? `${h}:${m.toString().padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

const WebPlayerBar = ({
  mediaElementRef,
  pendingResumeRef,
  media,
  expanded,
  setExpanded,
  isVideo,
  videoUnavailable,
  onVideoUnavailable,
  onRetryVideo,
  isMember,
  onUpgrade,
  isOpen,
  isPlaying,
  isLoading,
  setIsPlaying,
  setIsLoading,
  setCurrentTime,
  onTogglePlay,
  onSeek,
  onStop,
  onEnded,
  speed,
  onCycleSpeed,
  onReady,
}: WebPlayerBarProps) => {
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [previewEnded, setPreviewEnded] = useState(false);
  const [isNarrow, setIsNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < NARROW_BP);
  const [dockWide, setDockWide] = useState(() => typeof window !== "undefined" && window.innerWidth >= SIDEBAR_BP);
  // Volume mirrors the media element (kept in sync by its onVolumeChange, so the
  // slider also reflects the ↑/↓ keyboard shortcuts).
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const viewerId = useUserProfileId();
  const hlsRef = useRef<Hls | null>(null);
  const readyFiredRef = useRef(false);
  // Outgoing {episode id, position} captured when a source is torn down, so a
  // same-episode re-attach (audio⇄video swap) resumes from exactly there.
  const swapCaptureRef = useRef<{ id: number; time: number } | null>(null);
  // Dedupe the "video still processing" toast to once per episode.
  const videoFallbackNotifiedRef = useRef<number | null>(null);
  // One token refresh per track: an expired signed url fails exactly like a
  // broken stream, so it is worth retrying once — but only once.
  const signedRetryRef = useRef<string | null>(null);

  // Reflow the dock: one row on desktop, stacked (info / seek / transport) on
  // mobile so no control ever overflows the screen edge.
  useEffect(() => {
    const onResize = () => {
      setIsNarrow(window.innerWidth < NARROW_BP);
      setDockWide(window.innerWidth >= SIDEBAR_BP);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* For signed (premium) content, mint a Mux token before building the URL.
     `tokenNonce` re-runs this with `force` after a playback error, so a token
     that expired mid-episode is replaced rather than retried as-is. */
  const [token, setToken] = useState<string | undefined>();
  const [tokenNonce, setTokenNonce] = useState(0);
  useEffect(() => {
    let cancelled = false;
    if (media && requiresSignedToken(media, isVideo)) {
      getPlaybackToken(media.id, isVideo ? "video" : "audio", { force: tokenNonce > 0 }).then((t) => {
        if (!cancelled) setToken(t ?? undefined);
      });
    } else {
      setToken(undefined);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, isVideo, tokenNonce]);

  /* Reset the retry budget when the track changes. */
  useEffect(() => {
    setTokenNonce(0);
    signedRetryRef.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, isVideo]);

  const src = resolvePlayback(media, { video: isVideo, token, entitled: isMember }).url;

  /* Apply the playback rate (resets on each new source, so re-apply per track). */
  useEffect(() => {
    const el = mediaElementRef.current;
    if (el && Number.isFinite(speed) && speed > 0) el.playbackRate = speed;
  }, [speed, media?.id, mediaElementRef]);

  const skip = (delta: number) => {
    const el = mediaElementRef.current;
    if (el) onSeek((el.currentTime || 0) + delta);
  };

  /* Attach the HLS source whenever the track (or audio/video preference) changes. */
  useEffect(() => {
    const el = mediaElementRef.current;
    if (!el || !media || !src) return;

    readyFiredRef.current = false;
    setIsLoading(true);
    setProgress(0);
    setPreviewEnded(false);

    // Same-episode source swap (dock/minimize, background fallback, audio/video
    // toggle): resume the new track where the old one left off. The position was
    // captured in the previous run's cleanup, before el.src reset it to 0 (which
    // also fires a timeupdate(0) that corrupts the stored position — hence a ref).
    const cap = swapCaptureRef.current;
    swapCaptureRef.current = null;
    if (cap && cap.id === media.id && cap.time > 0) pendingResumeRef.current = cap.time;

    const handleReady = () => {
      if (readyFiredRef.current) return;
      readyFiredRef.current = true;
      setIsLoading(false);
      onReady();
    };

    // The current track failed to load. When it's the VIDEO track and the episode
    // also has an audio track, fall back to audio (Mux is commonly still processing a
    // freshly-uploaded video → 412 "Playback ID not ready") and tell the user once,
    // instead of leaving them on an endless spinner. A genuine audio failure just
    // drops the spinner.
    const audioFallbackExists = !!(media.playback_id || media.signed_playback_id);
    const handleTrackError = () => {
      if (readyFiredRef.current) return; // already playing — ignore late/benign errors

      /* Premium track: try once with a fresh token before calling it broken. */
      if (media && requiresSignedToken(media, isVideo) && signedRetryRef.current !== `${media.id}:${isVideo}`) {
        signedRetryRef.current = `${media.id}:${isVideo}`;
        setTokenNonce((n) => n + 1);
        return;
      }

      if (isVideo && audioFallbackExists) {
        if (videoFallbackNotifiedRef.current !== media.id) {
          videoFallbackNotifiedRef.current = media.id;
          showToast({ text: "Videoen er stadig ved at blive behandlet – vi afspiller lyden så længe.", status: "info" });
        }
        onVideoUnavailable();
      } else {
        /* Nothing left to try. Say so — this used to fail in silence, leaving a
           dock that looked like it was still loading forever. */
        setIsLoading(false);
        showToast({ text: "Afspilningen mislykkedes. Prøv igen om lidt.", status: "error" });
      }
    };

    // Use native HLS ONLY on Apple/WebKit (Safari, iOS, iPadOS), where it truly
    // works AND where hls.js must be avoided: hls.js fetches segments over XHR,
    // which Safari blocks with a CORS error on Mux chunks; it then error-loops and
    // crashes the tab on iOS ("A problem repeatedly occurred"). Everywhere else,
    // canPlayType("...mpegurl") is an unreliable signal — desktop/Android Chrome
    // return "maybe" but CANNOT decode the .m3u8 (MEDIA_ERR_SRC_NOT_SUPPORTED, the
    // player hangs at 0:00), so those engines must use hls.js (MSE).
    if (el.canPlayType("application/vnd.apple.mpegurl") && isAppleSafari()) {
      el.src = src;
      el.addEventListener("loadedmetadata", handleReady, { once: true });
    } else if (Hls.isSupported()) {
      const hls = new Hls(videoHlsConfig);
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(el);
      hls.on(Hls.Events.MANIFEST_PARSED, handleReady);
      // A fatal hls.js error (e.g. manifestLoadError with Mux's 412) is unrecoverable
      // — the video track can't play. Fall back to audio.
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data?.fatal) handleTrackError();
      });
    } else if (el.canPlayType("application/vnd.apple.mpegurl")) {
      // Last resort: a non-Apple engine that only offers native HLS.
      el.src = src;
      el.addEventListener("loadedmetadata", handleReady, { once: true });
    } else {
      // No HLS support at all — surface as "not loading" so the UI isn't stuck.
      setIsLoading(false);
    }

    // Native-HLS paths (Apple/WebKit, last-resort) fail via the element's own error
    // event; hls.js paths fail via its ERROR event above. Both funnel to the same
    // audio fallback.
    el.addEventListener("error", handleTrackError);

    return () => {
      // Capture the outgoing position before teardown — el.src reassignment and
      // hls.js destroy() both reset currentTime. A same-episode re-attach reads
      // this back above to resume seamlessly.
      if (el.currentTime > 0) swapCaptureRef.current = { id: media.id, time: el.currentTime };
      el.removeEventListener("loadedmetadata", handleReady);
      el.removeEventListener("error", handleTrackError);
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, isVideo, src]);

  /* Mux Data: one monitor per episode (keyed on media.id, not src) so token
     refreshes and audio/video swaps don't inflate the view count. The <video>
     element's own events feed views/watch-time; membership rides on custom_1.
     No-op until EXPO_PUBLIC_MUX_DATA_ENV_KEY is set. */
  useEffect(() => {
    const el = mediaElementRef.current;
    if (!el || !media) return;
    const data = buildMuxData({ media, isMember, viewerId, playerName: "pl-showet-web" });
    if (!data) return;
    try {
      mux.monitor(el, { debug: false, data });
    } catch {
      /* mux-embed failed to attach — playback is unaffected. */
    }
    return () => {
      try {
        mux.destroyMonitor(el);
      } catch {
        /* no-op */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id]);

  /* Now-playing card for the OS (iOS lock screen / Control Center, Android
     notification). Without explicit metadata iOS falls back to the site's small
     touch icon and upscales it into a blurry logo. Use a high-res, square episode
     image (Mux smart-crop at 1024px) so the artwork is sharp. */
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !media) return;
    // Guaranteed-to-load, sharp local logo. The Mux thumbnail can't be used here:
    // member episodes use a SIGNED Mux playback policy, so image.mux.com 403s
    // without a token — which left the lock screen blank. The white-background
    // crest (500×588) matches the OS now-playing card and always loads.
    const logo = `${typeof window !== "undefined" ? window.location.origin : ""}/images/pllogoWBG.png`;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: media.title ?? "PL Showet",
        artist: "PL Showet",
        album: media.collection ?? (isVideo ? "Video" : "Podcast"),
        artwork: [{ src: logo, sizes: "512x512", type: "image/png" }],
      });
    } catch {
      /* MediaMetadata unsupported — playback controls still work without artwork. */
    }
  }, [media?.id, media?.title, isVideo]);

  if (!media) return null;

  const artwork = episodeImage(media);

  // Non-members get a 30s preview of premium audio, then the paywall — the same
  // gate the public player enforces. This is the last line of defence: even if an
  // upstream guard is bypassed and a premium track reaches the dock, it can't play
  // in full for a non-member.
  const isPreviewLocked = !isMember && !!media.premium;
  const seekMax = isPreviewLocked ? PREVIEW_SECONDS : duration || 0;

  // Member players are minted from the club's gold: a warmer panel, a gold top
  // edge, a crest-marked status line and a glowing gold play button. Free players
  // keep the flat, utilitarian dark bar. The one signature is the play button.
  const GOLD = "#DFB50C";
  const GOLD_SOFT = "#F4D77A";
  const iconColor = isMember ? GOLD_SOFT : "#FAF9FB";
  // Shared circular top-bar buttons (minimize + close). Flexbox-centered so the SVG
  // icons sit dead-center — the old text "⌄"/"✕" glyphs relied on line-height and
  // drifted, which is what read as "weird".
  const circleBtnDark: CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.18)",
    background: "rgba(255,255,255,0.06)",
    color: "#FAF9FB",
    cursor: "pointer",
    transition: "background 0.15s ease, border-color 0.15s ease",
  };
  const circleBtnGold: CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderRadius: "50%",
    border: `1px solid ${GOLD}`,
    background: "rgba(223,181,12,0.16)",
    color: GOLD,
    cursor: "pointer",
    transition: "background 0.15s ease",
  };
  // A video episode expanded (not docked) plays fullscreen video; docked, it's audio.
  const videoFull = expanded && isVideo;
  const minimize = () => {
    setExpanded(false);
    router.push("/podcasts");
  };
  // The ✕ closes playback entirely and returns to the podcasts list.
  const exitToPodcasts = () => {
    onStop();
    router.push("/podcasts");
  };

  return (
    <>
      {renderExpanded()}
      <div
        style={{
          position: "fixed",
          zIndex: videoFull ? 1100 : 1000,
          // Docked: a bar flush to the bottom. On desktop it starts right of the
          // persistent sidebar (left: SIDEBAR_W) so it never covers the sidebar's
          // bottom buttons; on mobile the sidebar is a drawer, so it spans full
          // width. Expanded video: fill the whole screen.
          ...(videoFull ? { inset: 0 } : { left: dockWide ? SIDEBAR_W : 0, right: 0, bottom: 0 }),
          background: videoFull ? "#000" : isMember ? "linear-gradient(180deg, #1A0E26 0%, #0D0013 62%)" : "#0D0013",
          borderTop: videoFull ? "none" : isMember ? "1px solid rgba(223,181,12,0.55)" : "1px solid #2a1f33",
          color: "#FAF9FB",
          boxShadow: videoFull
            ? "none"
            : isMember
              ? "0 -10px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(244,215,122,0.16)"
              : "0 -8px 24px rgba(0,0,0,0.45)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Fullscreen video: top bar with minimize (→ audio dock) + gold exit. */}
        {videoFull && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", flexShrink: 0 }}>
            <span style={{ fontFamily: FONT_BOLD, fontSize: 11, letterSpacing: 1.6, opacity: 0.6, textTransform: "uppercase" }}>Afspiller nu</span>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={minimize}
                aria-label="Minimer afspiller"
                style={circleBtnDark}
              >
                <IconChevronDown size={22} color="#FAF9FB" />
              </button>
              <button
                type="button"
                onClick={exitToPodcasts}
                aria-label="Luk afspiller"
                title="Luk (Esc)"
                style={circleBtnGold}
              >
                <IconX size={18} color={GOLD} />
              </button>
            </div>
          </div>
        )}

        {/* The media element. For audio we keep it functional but visually hidden. */}
        <video
          ref={mediaElementRef}
          playsInline
          poster={artwork}
          style={{
            width: "100%",
            background: "#000",
            display: isVideo && isOpen ? "block" : "none",
            ...(videoFull
              ? { flex: 1, minHeight: 0, maxHeight: "none", objectFit: "contain" as const }
              : { maxHeight: isVideo && isOpen ? "min(60vh, 420px)" : 0 }),
          }}
          onPlaying={() => {
            setIsPlaying(true);
            setIsLoading(false);
          }}
          onPause={() => setIsPlaying(false)}
          onWaiting={() => setIsLoading(true)}
          onCanPlay={() => setIsLoading(false)}
          onVolumeChange={(e) => {
            const el = e.target as HTMLVideoElement;
            setVolume(el.volume);
            setMuted(el.muted);
          }}
          onDurationChange={(e) => setDuration((e.target as HTMLVideoElement).duration)}
          onTimeUpdate={(e) => {
            const el = e.target as HTMLVideoElement;
            const t = el.currentTime;
            if (isPreviewLocked && t >= PREVIEW_SECONDS) {
              el.pause();
              el.currentTime = PREVIEW_SECONDS;
              setProgress(PREVIEW_SECONDS);
              setCurrentTime(PREVIEW_SECONDS);
              setPreviewEnded(true);
              setIsPlaying(false);
              return;
            }
            setProgress(t);
            setCurrentTime(t);
          }}
          onEnded={onEnded}
        />

        {previewEnded && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "10px 16px",
              maxWidth: 900,
              width: "100%",
              margin: "0 auto",
              boxSizing: "border-box",
              borderBottom: "1px solid rgba(223,181,12,0.4)",
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: FONT_SEMIBOLD, fontSize: 14 }}>Forhåndsvisningen er slut</div>
              <div style={{ fontFamily: FONT, fontSize: 12, opacity: 0.6 }}>Bliv medlem for at høre hele afsnittet.</div>
            </div>
            <button
              type="button"
              onClick={onUpgrade}
              style={{
                background: "#DFB50C",
                color: "#0D0013",
                border: "none",
                borderRadius: 3,
                padding: "10px 18px",
                fontFamily: FONT_SEMIBOLD,
                fontSize: 12,
                letterSpacing: 1,
                cursor: "pointer",
                flexShrink: 0,
                textTransform: "uppercase",
              }}
            >
              Bliv medlem
            </button>
          </div>
        )}

        {renderBar()}
      </div>
    </>
  );

  function renderExpanded() {
    if (isVideo || !expanded || !media) return null;

    const collection = media.collection ?? "Podcast";
    const ringColor = isMember ? "rgba(223,181,12,0.6)" : "rgba(140,120,230,0.55)";
    const artBorder = isMember ? GOLD : "#FAF9FB";
    const ART = "clamp(200px, 52vw, 300px)";
    const timeStyle = { fontFamily: "Inter", fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" as const };

    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1100,
          display: "flex",
          flexDirection: "column",
          background: "radial-gradient(120% 80% at 50% 0%, #1D1029 0%, #0D0013 58%)",
          color: "#FAF9FB",
        }}
      >
        <style>{`
          @keyframes plsSonar { 0% { transform: translate(-50%, -50%) scale(0.72); opacity: 0.55; } 100% { transform: translate(-50%, -50%) scale(1.9); opacity: 0; } }
          @keyframes plsArtPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.035); } }
          @keyframes plsGlowSpin { to { transform: rotate(360deg); } }
        `}</style>

        {/* Top bar: collapse back to the dock (playback keeps going). */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 20px" }}>
          <span style={{ fontFamily: FONT_BOLD, fontSize: 11, letterSpacing: 1.6, opacity: 0.55, textTransform: "uppercase" }}>Afspiller nu</span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Minimize back to the docked bar (playback keeps going). */}
            <button
              type="button"
              onClick={() => {
                setExpanded(false);
                router.push("/podcasts");
              }}
              aria-label="Minimer afspiller"
              style={circleBtnDark}
            >
              <IconChevronDown size={22} color="#FAF9FB" />
            </button>
            {/* Gold ✕ — exits the player entirely (same as Esc). */}
            <button type="button" onClick={exitToPodcasts} aria-label="Luk afspiller" title="Luk (Esc)" style={circleBtnGold}>
              <IconX size={18} color={GOLD} />
            </button>
          </div>
        </div>

        {/* Video still processing (Mux not ready): we fell back to the audio track —
            explain why and let the user retry the video once it's encoded. */}
        {videoUnavailable && (
          <div
            style={{
              margin: "0 20px 8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              flexWrap: "wrap",
              padding: "10px 14px",
              borderRadius: 12,
              background: "rgba(251,191,36,0.12)",
              border: "1px solid rgba(251,191,36,0.35)",
            }}
          >
            <span style={{ fontFamily: "Inter", fontSize: 13, color: "#FBBF24", textAlign: "center" }}>
              Videoen bliver stadig behandlet — vi afspiller lyden så længe.
            </span>
            <button
              type="button"
              onClick={() => {
                // Let a still-processing retry re-notify rather than silently re-fall-back.
                videoFallbackNotifiedRef.current = null;
                onRetryVideo();
              }}
              style={{
                fontFamily: FONT_BOLD,
                fontSize: 11,
                letterSpacing: 0.5,
                textTransform: "uppercase",
                color: "#0D0013",
                background: "#FBBF24",
                border: "none",
                borderRadius: 999,
                padding: "6px 12px",
                cursor: "pointer",
              }}
            >
              Prøv video igen
            </button>
          </div>
        )}

        {/* Centre: circular artwork with sonar sound-waves. */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 30,
            padding: "0 24px",
            overflowY: "auto",
          }}
        >
          <div
            style={{
              position: "relative",
              width: ART,
              height: ART,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {/* Sonar rings — only animate while playing. */}
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  width: "100%",
                  height: "100%",
                  borderRadius: "50%",
                  border: `2px solid ${ringColor}`,
                  transform: "translate(-50%, -50%)",
                  animation: `plsSonar 2.8s ease-out ${i * 0.9}s infinite`,
                  animationPlayState: isPlaying ? "running" : "paused",
                  opacity: isPlaying ? undefined : 0,
                }}
              />
            ))}
            {/* Rotating soft glow behind the disc. */}
            <div
              style={{
                position: "absolute",
                width: "112%",
                height: "112%",
                borderRadius: "50%",
                background: `conic-gradient(from 0deg, transparent 0deg, ${isMember ? "rgba(223,181,12,0.5)" : "rgba(140,120,230,0.5)"} 120deg, transparent 260deg)`,
                filter: "blur(8px)",
                animation: "plsGlowSpin 9s linear infinite",
                animationPlayState: isPlaying ? "running" : "paused",
              }}
            />
            <img
              src={artwork}
              alt=""
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "50%",
                objectFit: "cover",
                border: `4px solid ${artBorder}`,
                background: "#1a1020",
                boxShadow: isMember ? "0 0 44px rgba(223,181,12,0.4)" : "0 20px 44px rgba(0,0,0,0.6)",
                position: "relative",
                zIndex: 2,
                animation: isPlaying ? "plsArtPulse 3.4s ease-in-out infinite" : "none",
              }}
            />
          </div>

          <div style={{ textAlign: "center", maxWidth: 560 }}>
            <div
              style={{
                fontFamily: FONT_BOLD,
                fontSize: 11,
                letterSpacing: 1.5,
                color: isMember ? GOLD : "#9CA3AF",
                textTransform: "uppercase",
                marginBottom: 8,
              }}
            >
              {collection}
            </div>
            <div style={{ fontFamily: "Anton", fontSize: "clamp(22px, 5vw, 30px)", lineHeight: 1.15, marginBottom: 12 }}>{media.title}</div>
            {media.description ? (
              <div
                style={{
                  fontFamily: FONT,
                  fontSize: 13.5,
                  lineHeight: 1.6,
                  opacity: 0.6,
                  display: "-webkit-box",
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {media.description}
              </div>
            ) : null}
          </div>
        </div>

        {/* Bottom: preview banner, progress, transport. */}
        <div
          style={{
            padding: "16px 24px calc(26px + env(safe-area-inset-bottom))",
            maxWidth: 620,
            width: "100%",
            margin: "0 auto",
            boxSizing: "border-box",
          }}
        >
          {previewEnded && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: FONT_SEMIBOLD, fontSize: 14 }}>Forhåndsvisningen er slut</div>
                <div style={{ fontFamily: FONT, fontSize: 12, opacity: 0.6 }}>Bliv medlem for at høre hele afsnittet.</div>
              </div>
              <button
                type="button"
                onClick={onUpgrade}
                style={{
                  background: "#DFB50C",
                  color: "#0D0013",
                  border: "none",
                  borderRadius: 3,
                  padding: "10px 18px",
                  fontFamily: FONT_SEMIBOLD,
                  fontSize: 12,
                  letterSpacing: 1,
                  cursor: "pointer",
                  textTransform: "uppercase",
                  flexShrink: 0,
                }}
              >
                Bliv medlem
              </button>
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={timeStyle}>{formatTime(progress)}</span>
            <input
              type="range"
              min={0}
              max={seekMax}
              step={1}
              value={Math.min(progress, seekMax)}
              onChange={(e) => {
                const t = Math.min(Number(e.target.value), seekMax);
                setProgress(t);
                onSeek(t);
                if (isPreviewLocked && t < PREVIEW_SECONDS) setPreviewEnded(false);
              }}
              style={{ flex: 1, accentColor: "#DFB50C", cursor: "pointer" }}
              aria-label="Søgning"
            />
            <span style={timeStyle}>{formatTime(seekMax)}</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 24, marginTop: 22 }}>
            {/* Left + right groups are flex:1 so the play button stays dead-center
                under the seek bar, regardless of the speed pill on the left. */}
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 24 }}>
            <button
              type="button"
              onClick={onCycleSpeed}
              aria-label="Afspilningshastighed"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 46,
                height: 34,
                border: isMember ? "1px solid rgba(223,181,12,0.5)" : "1px solid rgba(255,255,255,0.22)",
                borderRadius: 17,
                background: "transparent",
                color: isMember ? GOLD_SOFT : "#FAF9FB",
                cursor: "pointer",
                fontFamily: FONT_SEMIBOLD,
                fontSize: 13,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {`${speed}×`}
            </button>
            <button
              type="button"
              onClick={() => skip(-15)}
              aria-label="15 sekunder tilbage"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 48,
                height: 48,
                border: "none",
                background: "transparent",
                color: iconColor,
                cursor: "pointer",
              }}
            >
              <IconRewindBackward15 size={30} color={iconColor} />
            </button>
            </div>
            <button
              type="button"
              onClick={previewEnded ? onUpgrade : onTogglePlay}
              aria-label={previewEnded ? "Bliv medlem" : isPlaying ? "Pause" : "Afspil"}
              style={{
                width: 74,
                height: 74,
                borderRadius: "50%",
                border: "none",
                background: isMember ? "radial-gradient(circle at 34% 28%, #F4D77A 0%, #DFB50C 56%, #B8930A 100%)" : "#DFB50C",
                boxShadow: isMember ? "0 0 0 1px rgba(244,215,122,0.7), 0 6px 26px rgba(223,181,12,0.55)" : "0 6px 20px rgba(0,0,0,0.4)",
                color: "#130019",
                cursor: "pointer",
                fontSize: 28,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {previewEnded ? (
                <IconLock size={26} color="#130019" />
              ) : isLoading ? (
                "…"
              ) : isPlaying ? (
                <IconPlayerPauseFilled size={30} color="#130019" />
              ) : (
                <IconPlayerPlayFilled size={30} color="#130019" />
              )}
            </button>
            <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "flex-start", gap: 24 }}>
            <button
              type="button"
              onClick={() => skip(15)}
              aria-label="15 sekunder frem"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 48,
                height: 48,
                border: "none",
                background: "transparent",
                color: iconColor,
                cursor: "pointer",
              }}
            >
              <IconRewindForward15 size={30} color={iconColor} />
            </button>
            {/* Volume: mute toggle + slider. Mirrors the speed pill on the left so
                the play button stays centred. Stays in sync with the ↑/↓ keys via
                the media element's onVolumeChange. Hidden on phones (hardware volume
                + no room in the row). */}
            {!isNarrow && (
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    const el = mediaElementRef.current;
                    if (el) el.muted = !el.muted;
                  }}
                  aria-label={muted || volume === 0 ? "Slå lyd til" : "Slå lyd fra"}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 34,
                    height: 34,
                    border: "none",
                    background: "transparent",
                    color: iconColor,
                    cursor: "pointer",
                  }}
                >
                  {muted || volume === 0 ? (
                    <IconVolume3 size={22} color={iconColor} />
                  ) : volume < 0.5 ? (
                    <IconVolume2 size={22} color={iconColor} />
                  ) : (
                    <IconVolume size={22} color={iconColor} />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    const el = mediaElementRef.current;
                    if (el) {
                      el.muted = v === 0;
                      el.volume = v;
                    }
                  }}
                  aria-label="Lydstyrke"
                  style={{ width: 92, accentColor: "#DFB50C", cursor: "pointer" }}
                />
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderBar() {
    if (!media) return null;
    const art = (
      <img
        src={artwork}
        alt=""
        width={44}
        height={44}
        style={{
          borderRadius: 8,
          objectFit: "cover",
          background: "#1a1020",
          flexShrink: 0,
          ...(isMember ? { border: `1.5px solid ${GOLD}`, boxShadow: "0 0 12px rgba(223,181,12,0.35)" } : null),
        }}
      />
    );

    const collection = media.collection ?? (isVideo ? "Video" : "Podcast");
    const meta = (
      <div style={{ minWidth: 0, flex: "0 1 220px" }}>
        <div
          style={{
            fontFamily: FONT_SEMIBOLD,
            fontSize: 14,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {media.title}
        </div>
        {isMember ? (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 3, minWidth: 0 }}>
            <img src="/images/pllogo.png" alt="" width={13} height={13} style={{ objectFit: "contain", flexShrink: 0 }} />
            <span style={{ fontFamily: FONT_BOLD, fontSize: 10.5, letterSpacing: 1.2, color: GOLD }}>MEDLEM</span>
            <span
              style={{
                fontFamily: FONT,
                fontSize: 11,
                opacity: 0.5,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              · {collection}
            </span>
          </div>
        ) : (
          <div style={{ fontFamily: FONT, fontSize: 12, opacity: 0.6 }}>{collection}</div>
        )}
      </div>
    );

    // Tapping the now-playing area opens the full podcast player (audio only).
    const nowPlaying = (
      <div
        onClick={isVideo ? undefined : () => setExpanded(true)}
        role={isVideo ? undefined : "button"}
        aria-label={isVideo ? undefined : "Åbn afspiller"}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          minWidth: 0,
          flex: isNarrow ? 1 : "0 1 auto",
          cursor: isVideo ? "default" : "pointer",
        }}
      >
        {art}
        {meta}
      </div>
    );

    const skipBack = (
      <button
        type="button"
        onClick={() => skip(-15)}
        aria-label="15 sekunder tilbage"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 36,
          height: 36,
          border: "none",
          background: "transparent",
          color: iconColor,
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <IconRewindBackward15 size={22} color={iconColor} />
      </button>
    );

    const play = (
      <button
        type="button"
        onClick={previewEnded ? onUpgrade : onTogglePlay}
        aria-label={previewEnded ? "Bliv medlem" : isPlaying ? "Pause" : "Afspil"}
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          border: "none",
          // Signature: the member play button is a minted gold coin — gold
          // gradient, a bright ring and a soft glow. Free players get a flat disc.
          background: isMember ? "radial-gradient(circle at 34% 28%, #F4D77A 0%, #DFB50C 56%, #B8930A 100%)" : "#DFB50C",
          boxShadow: isMember ? "0 0 0 1px rgba(244,215,122,0.7), 0 4px 18px rgba(223,181,12,0.5)" : "none",
          color: "#130019",
          cursor: "pointer",
          fontSize: 18,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {previewEnded ? (
          <IconLock size={18} color="#130019" />
        ) : isLoading ? (
          "…"
        ) : isPlaying ? (
          <IconPlayerPauseFilled size={20} color="#130019" />
        ) : (
          <IconPlayerPlayFilled size={20} color="#130019" />
        )}
      </button>
    );

    const skipFwd = (
      <button
        type="button"
        onClick={() => skip(15)}
        aria-label="15 sekunder frem"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 36,
          height: 36,
          border: "none",
          background: "transparent",
          color: iconColor,
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <IconRewindForward15 size={22} color={iconColor} />
      </button>
    );

    const speedBtn = (
      <button
        type="button"
        onClick={onCycleSpeed}
        aria-label="Afspilningshastighed"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minWidth: 40,
          height: 30,
          border: isMember ? "1px solid rgba(223,181,12,0.5)" : "1px solid rgba(255,255,255,0.22)",
          borderRadius: 15,
          background: "transparent",
          color: isMember ? GOLD_SOFT : "#FAF9FB",
          cursor: "pointer",
          fontFamily: FONT_SEMIBOLD,
          fontSize: 12,
          flexShrink: 0,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {`${speed}×`}
      </button>
    );

    const seek = (
      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 120 }}>
        <span style={{ fontFamily: "Inter", fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{formatTime(progress)}</span>
        <input
          type="range"
          min={0}
          max={seekMax}
          step={1}
          value={Math.min(progress, seekMax)}
          onChange={(e) => {
            // In preview the timeline is clamped to the 30s window.
            const t = Math.min(Number(e.target.value), seekMax);
            setProgress(t);
            onSeek(t);
            if (isPreviewLocked && t < PREVIEW_SECONDS) setPreviewEnded(false);
          }}
          style={{ flex: 1, accentColor: "#DFB50C", cursor: "pointer" }}
          aria-label="Søgning"
        />
        <span style={{ fontFamily: "Inter", fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{formatTime(seekMax)}</span>
      </div>
    );

    const closeBtn = (
      <button
        type="button"
        onClick={exitToPodcasts}
        aria-label="Luk afspiller"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 32,
          height: 32,
          background: "transparent",
          border: "none",
          color: GOLD,
          opacity: 0.9,
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <IconX size={18} color={GOLD} />
      </button>
    );

    if (isNarrow) {
      // Stacked: info row, then seek, then centred transport — nothing overflows.
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            padding: "10px 14px",
            width: "100%",
            margin: "0 auto",
            boxSizing: "border-box",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%" }}>
            {nowPlaying}
            {closeBtn}
          </div>
          {seek}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18 }}>
            {skipBack}
            {play}
            {skipFwd}
            {speedBtn}
          </div>
        </div>
      );
    }

    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "10px 16px",
          maxWidth: 900,
          width: "100%",
          margin: "0 auto",
          boxSizing: "border-box",
        }}
      >
        {nowPlaying}
        {skipBack}
        {play}
        {skipFwd}
        {speedBtn}
        {seek}
        {closeBtn}
      </div>
    );
  }
};
