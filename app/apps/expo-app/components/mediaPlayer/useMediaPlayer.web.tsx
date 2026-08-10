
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

/** Non-members hear the first {@link PREVIEW_SECONDS}s of premium audio, then hit
 *  the paywall — same UX as the public site. Client-side cap (see the preview
 *  enforcement note in api/content.ts). */
const PREVIEW_SECONDS = 30;

/** Optional playback context: autoplay flag + the list to queue up after this item. */
type LoadOptions = { autoPlay?: boolean; queue?: Content[]; index?: number };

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
    (next: Content, options?: LoadOptions) => {
      const autoPlay = options?.autoPlay ?? true;
      // Premium audio loads for non-members as a 30s preview (the docked bar caps
      // it and surfaces the paywall). Premium video still routes straight to the
      // paywall here — its preview lives in the fullscreen video overlay.
      const isVideoContent = next.content_type === "Video" || !!next.video_playback_id;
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
  useEffect(() => () => {
    if (sleepTimeoutRef.current) clearTimeout(sleepTimeoutRef.current);
  }, []);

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
        media={media}
        isVideo={isVideo}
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
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const WebPlayerBar = ({
  mediaElementRef,
  media,
  isVideo,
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
    setPreviewEnded(false);

    const handleReady = () => {
      if (readyFiredRef.current) return;
      readyFiredRef.current = true;
      setIsLoading(false);
      onReady();
    };

    if (Hls.isSupported()) {
      // Chrome/Firefox/etc. can't demux HLS in <video> even though
      // canPlayType("application/vnd.apple.mpegurl") returns "maybe" (which would
      // set el.src and fail with MEDIA_ERR_SRC_NOT_SUPPORTED). Use hls.js via MSE.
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

  return (
    <div
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        // Dock above the bottom tab bar rather than covering it.
        bottom: spacing.navigation.height + spacing.navigation.safeAreaInset,
        zIndex: 1000,
        background: isMember ? "linear-gradient(180deg, #1A0E26 0%, #0D0013 62%)" : "#0D0013",
        borderTop: isMember ? "1px solid rgba(223,181,12,0.55)" : "1px solid #2a1f33",
        color: "#FAF9FB",
        boxShadow: isMember
          ? "0 -10px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(244,215,122,0.16)"
          : "0 -8px 24px rgba(0,0,0,0.45)",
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
            <div style={{ fontWeight: 700, fontSize: 14 }}>Forhåndsvisningen er slut</div>
            <div style={{ fontSize: 12, opacity: 0.6 }}>Bliv medlem for at høre hele afsnittet.</div>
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
              fontWeight: 700,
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
  );

  function renderBar() {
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
            fontWeight: 700,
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
            <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1.2, color: GOLD }}>MEDLEM</span>
            <span
              style={{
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
          <div style={{ fontSize: 12, opacity: 0.6 }}>{collection}</div>
        )}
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
          background: isMember
            ? "radial-gradient(circle at 34% 28%, #F4D77A 0%, #DFB50C 56%, #B8930A 100%)"
            : "#DFB50C",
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
        {previewEnded ? "🔒" : isLoading ? "…" : isPlaying ? "❚❚" : "►"}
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
          minWidth: 40,
          height: 30,
          border: isMember ? "1px solid rgba(223,181,12,0.5)" : "1px solid rgba(255,255,255,0.22)",
          borderRadius: 15,
          background: "transparent",
          color: isMember ? GOLD_SOFT : "#FAF9FB",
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
        <span style={{ fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" }}>{formatTime(seekMax)}</span>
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
