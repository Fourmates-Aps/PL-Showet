/**
 * Web media player.
 *
 * Drop-in replacement for the native `useMediaPlayer.tsx` — Metro resolves this
 * `.web.tsx` variant only on web, so iOS/Android keep the native react-native-
 * video + Chromecast implementation untouched. It exposes the same two public
 * exports consumers use (`MediaPlayerProvider`, `useMediaPlayer`) and the same
 * context shape, but is backed by a plain HTML5 <video> element and hls.js for
 * Mux HLS streams (which non-Safari browsers cannot play natively).
 *
 * The provider renders its children plus a fixed, docked player bar that owns
 * the media element, so playback UI is available on every protected route.
 */
import { useDispatch, useSelector } from "@/redux";
import { mediaPlayerActions, mediaPlayerSelectors, PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import { RootState, store } from "@/redux/store";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { spacing } from "@/theme/spacing";
import { track } from "@/tracking";
import { getPlaybackUrl, requiresSignedToken } from "@/utils/getPlaybackUri";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { videoHlsConfig } from "@/utils/hlsConfig";
import { useIsMember } from "@/utils/useUserProfile";
import Hls from "hls.js";
import { IconRewindBackward15, IconRewindForward15 } from "@tabler/icons-react-native";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { Content } from "../content/types";

export type MediaType = "Audio" | "Video";

/** Below this width the single control row can't fit; the dock stacks instead. */
const NARROW_BP = 720;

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
  load: (media: Content, autoPlay?: boolean) => void;
  isLoading: boolean;
  isFullscreen: boolean;
  isOpen: boolean;
  isPeeking: boolean;
  isPlaying: boolean;
  isSeekingRef: React.RefObject<boolean>;
  isVideo: boolean;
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
  const [prefersContentType, setPrefersContentTypeState] = useState<MediaType>("Audio");

  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const media = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying);
  const speed = useSelector(mediaPlayerSelectors.selectSpeed);
  const setSpeed = useCallback((value: number) => dispatch(mediaPlayerActions.setSpeed(value)), [dispatch]);
  const isVideo = media?.content_type === "Video" || (prefersContentType === "Video" && !!media?.video_playback_id);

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
    setIsOpen(true);
    void mediaElementRef.current?.play().catch(() => {
      /* Autoplay can be blocked before a user gesture — ignore. */
    });
  }, []);

  const pause = useCallback(() => {
    mediaElementRef.current?.pause();
  }, []);

  const stop = useCallback(() => {
    const el = mediaElementRef.current;
    if (el) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
    setIsPlaying(false);
    setIsOpen(false);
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
    (next: Content, autoPlay = true) => {
      const isNotAllowedToPlay = next.premium && !isMember;

      track("CONTENT_PLAY_ATTEMPT", { success: !isNotAllowedToPlay, ...next });

      if (isNotAllowedToPlay) {
        subscribe({ source: "media_player" });
        return;
      }

      shouldPlayOnLoadRef.current = autoPlay;
      dispatch(mediaPlayerActions.load(next));
      setIsOpen(true);
    },
    [dispatch, isMember, subscribe],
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
        onChangeIndex: noop,
        pause,
        play,
        prefersContentType,
        props: {},
        seek,
        setCurrentTime,
        setPrefersContentType,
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
        media={media}
        isVideo={isVideo}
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
          const resumeAt = id ? state.mediaPlayer.currentTime[id] : undefined;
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
  media: Content | null;
  isVideo: boolean;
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
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const WebPlayerBar = ({
  mediaElementRef,
  media,
  isVideo,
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
  const [isNarrow, setIsNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < NARROW_BP);
  const hlsRef = useRef<Hls | null>(null);
  const readyFiredRef = useRef(false);

  // Reflow the dock: one row on desktop, stacked (info / seek / transport) on
  // mobile so no control ever overflows the screen edge.
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < NARROW_BP);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* For signed (premium) content, mint a short-lived Mux token before building the URL. */
  const [token, setToken] = useState<string | undefined>();
  useEffect(() => {
    let cancelled = false;
    if (media && requiresSignedToken(media, isVideo)) {
      getPlaybackToken(media.id, isVideo ? "video" : "audio").then((t) => {
        if (!cancelled) setToken(t ?? undefined);
      });
    } else {
      setToken(undefined);
    }
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, isVideo]);

  const src = getPlaybackUrl(media, isVideo, token);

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

    const handleReady = () => {
      if (readyFiredRef.current) return;
      readyFiredRef.current = true;
      setIsLoading(false);
      onReady();
    };

    if (el.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari plays HLS natively.
      el.src = src;
      el.addEventListener("loadedmetadata", handleReady, { once: true });
    } else if (Hls.isSupported()) {
      const hls = new Hls(videoHlsConfig);
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(el);
      hls.on(Hls.Events.MANIFEST_PARSED, handleReady);
    } else {
      // No HLS support at all — surface as "not loading" so the UI isn't stuck.
      setIsLoading(false);
    }

    return () => {
      el.removeEventListener("loadedmetadata", handleReady);
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [media?.id, isVideo, src]);

  if (!media) return null;

  const artwork = media.image ?? `https://image.mux.com/${media.playback_id}/thumbnail.jpg`;

  return (
    <div
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        // Dock above the bottom tab bar rather than covering it.
        bottom: spacing.navigation.height + spacing.navigation.safeAreaInset,
        zIndex: 1000,
        background: "#0D0013",
        borderTop: "1px solid #2a1f33",
        color: "#FAF9FB",
        boxShadow: "0 -8px 24px rgba(0,0,0,0.45)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* The media element. For audio we keep it functional but visually hidden. */}
      <video
        ref={mediaElementRef}
        playsInline
        poster={artwork}
        style={{
          width: "100%",
          maxHeight: isVideo && isOpen ? "min(60vh, 420px)" : 0,
          background: "#000",
          display: isVideo && isOpen ? "block" : "none",
        }}
        onPlaying={() => {
          setIsPlaying(true);
          setIsLoading(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onDurationChange={(e) => setDuration((e.target as HTMLVideoElement).duration)}
        onTimeUpdate={(e) => {
          const t = (e.target as HTMLVideoElement).currentTime;
          setProgress(t);
          setCurrentTime(t);
        }}
        onEnded={onEnded}
      />

      {renderBar()}
    </div>
  );

  function renderBar() {
    const art = (
      <img
        src={artwork}
        alt=""
        width={44}
        height={44}
        style={{ borderRadius: 8, objectFit: "cover", background: "#1a1020", flexShrink: 0 }}
      />
    );

    const meta = (
      <div style={{ minWidth: 0, flex: "0 1 220px" }}>
        <div
          style={{
            fontWeight: 700,
            fontSize: 14,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {media.title}
        </div>
        <div style={{ fontSize: 12, opacity: 0.6 }}>{media.collection ?? (isVideo ? "Video" : "Podcast")}</div>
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
          color: "#FAF9FB",
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <IconRewindBackward15 size={22} color="#FAF9FB" />
      </button>
    );

    const play = (
      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? "Pause" : "Afspil"}
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          border: "none",
          background: "#DFB50C",
          color: "#130019",
          cursor: "pointer",
          fontSize: 18,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {isLoading ? "…" : isPlaying ? "❚❚" : "►"}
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
          color: "#FAF9FB",
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        <IconRewindForward15 size={22} color="#FAF9FB" />
      </button>
    );

    const speedBtn = (
      <button
        type="button"
        onClick={onCycleSpeed}
        aria-label="Afspilningshastighed"
        style={{
          minWidth: 40,
          height: 30,
          border: "1px solid rgba(255,255,255,0.22)",
          borderRadius: 15,
          background: "transparent",
          color: "#FAF9FB",
          cursor: "pointer",
          fontSize: 12,
          fontWeight: 700,
          flexShrink: 0,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {`${speed}×`}
      </button>
    );

    const seek = (
      <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 120 }}>
        <span style={{ fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{formatTime(progress)}</span>
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={1}
          value={Math.min(progress, duration || 0)}
          onChange={(e) => {
            const t = Number(e.target.value);
            setProgress(t);
            onSeek(t);
          }}
          style={{ flex: 1, accentColor: "#DFB50C", cursor: "pointer" }}
          aria-label="Søgning"
        />
        <span style={{ fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{formatTime(duration)}</span>
      </div>
    );

    const closeBtn = (
      <button
        type="button"
        onClick={onStop}
        aria-label="Luk afspiller"
        style={{
          background: "transparent",
          border: "none",
          color: "#FAF9FB",
          opacity: 0.6,
          cursor: "pointer",
          fontSize: 20,
          flexShrink: 0,
        }}
      >
        ✕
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
            <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
              {art}
              {meta}
            </div>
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
        {art}
        {meta}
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
