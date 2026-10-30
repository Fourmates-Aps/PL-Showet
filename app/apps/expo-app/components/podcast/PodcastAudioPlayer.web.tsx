import Hls from "hls.js";
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconRewindBackward15,
  IconRewindForward15,
  IconVolume,
  IconVolume2,
  IconVolume3,
} from "@tabler/icons-react-native";
import { CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import { useResumePosition } from "@/utils/useResumePosition";
import type { Episode } from "@/types/Content";
import { getPlaybackToken } from "@/services/mux/getPlaybackToken";
import { previewSeconds, requiresSignedToken, resolvePlayback } from "@/utils/getPlaybackUri";
import { videoHlsConfig } from "@/utils/hlsConfig";
import { isAppleSafari } from "@/utils/isAppleSafari";
import { episodeImage } from "@/utils/muxImage";

const GOLD = "#DFB50C";
const GOLD_SOFT = "#F4D77A";

// hh:mm:ss with two-digit segments, matching the episode cards. The old m:ss let the
// minutes overflow past 60 (e.g. a 2h47m episode showed "167:35" instead of "02:47:35").
const fmt = (seconds: number) => {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

interface Props {
  episode: Episode;
  /** Members stream the episode over a signed url; otherwise a premium episode
      resolves to its short public preview clip. */
  entitled: boolean;
  onUpgrade: () => void;
}

/**
 * Inline podcast audio player for the episode page: a circular thumbnail with
 * animated sonar sound-waves, plus the full transport (speed, ±15s, play, seek).
 * Self-contained (its own <audio> + HLS) so it lives in the page flow.
 */
export const PodcastAudioPlayer = ({ episode, entitled, onUpgrade }: Props) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const previewEndedRef = useRef(false);

  /* One seek per source attach: `onLoadedMetadata` can fire more than once. */
  const resumeAppliedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [token, setToken] = useState<string | undefined>();
  // Mobile-first: phones get tighter spacing, smaller transport, and drop the
  // volume slider (hardware volume covers it) so the row never overflows.
  const [isPhone, setIsPhone] = useState(() => typeof window !== "undefined" && window.innerWidth < 600);

  const cap = previewSeconds(episode);
  const isPreviewLocked = !entitled && !!episode.premium;

  /* Resume, mirroring the native twin. A preview-locked episode opts out: the
     clip is only ~30s, so a stored position would sit in its final seconds and
     raise the paywall as soon as the card opened. */
  const resume = useResumePosition(episode.id, !isPreviewLocked);
  const seekMax = isPreviewLocked ? cap : duration || 0;

  /* Save the exact spot when the player goes away — a route change, or the
     visitor navigating off /oplev-podcasts. `onTimeUpdate` only writes every
     few seconds, so without this the position rounds back to the last tick.
     Closing the tab outright skips React cleanup and loses at most those few
     seconds, which is a fair trade against a write on every frame. */
  useEffect(() => {
    return () => resume.flush();
  }, [resume]);
  /* The preview clip's frame for premium rows: their own public playback id stops
     serving images once it is revoked. */
  const artwork = episodeImage(episode);

  /* Mint a signed Mux token for premium audio before building the URL — only for
     an entitled listener. Asking as a signed-out visitor just earns a 403 and
     would register as a token failure, drowning out the real ones. */
  useEffect(() => {
    let cancelled = false;
    if (entitled && requiresSignedToken(episode, false)) {
      getPlaybackToken(episode.id, "audio").then((t) => {
        if (!cancelled) setToken(t ?? undefined);
      });
    } else {
      setToken(undefined);
    }
    return () => {
      cancelled = true;
    };
  }, [episode.id, episode, entitled]);

  const src = resolvePlayback(episode, { video: false, token, entitled }).url;

  /* Apply speed (resets per source). */
  useEffect(() => {
    const el = audioRef.current;
    if (el && Number.isFinite(speed) && speed > 0) el.playbackRate = speed;
  }, [speed, episode.id]);

  /* Reflect volume/mute onto the element. */
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = volume;
    el.muted = muted || volume === 0;
  }, [volume, muted]);

  /* Track phone width for the mobile-first layout. */
  useEffect(() => {
    const onResize = () => setIsPhone(window.innerWidth < 600);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* Stop playback when navigating away. On web the episode screen can stay
     mounted (expo-router keeps it), so an unmount cleanup isn't enough — pausing
     on blur prevents two episodes from playing at once. Background-tab playback
     (MediaSession) is unaffected; this only fires on in-app screen changes. */
  useFocusEffect(
    useCallback(() => {
      return () => {
        audioRef.current?.pause();
      };
    }, []),
  );

  /* Keep the preview-ended ref in sync for the (stable) MediaSession handlers. */
  useEffect(() => {
    previewEndedRef.current = previewEnded;
  }, [previewEnded]);

  /* Push now-playing metadata to the OS (lock screen / notification / media keys). */
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: episode.title ?? "PL Showet",
        artist: "PL Showet",
        album: episode.tag ?? "Podcast",
        artwork: artwork ? [{ src: artwork, sizes: "512x512", type: "image/jpeg" }] : [],
      });
    } catch {
      /* MediaMetadata unsupported — controls still work without artwork. */
    }
  }, [episode.id, episode.title, episode.tag, artwork]);

  /* Wire lock-screen transport controls. Handlers read the live <audio> element
     (+ a ref for preview state) so they never go stale. Registered per source. */
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const ms = navigator.mediaSession;

    const clampSeek = (t: number) => (isPreviewLocked ? Math.min(Math.max(0, t), cap) : Math.max(0, t));
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        /* Some UAs don't support every action — ignore. */
      }
    };

    set("play", () => {
      const el = audioRef.current;
      if (el && !previewEndedRef.current) el.play().catch(() => {});
    });
    set("pause", () => audioRef.current?.pause());
    set("seekbackward", (details) => {
      const el = audioRef.current;
      if (el) el.currentTime = clampSeek((el.currentTime || 0) - (details.seekOffset || 15));
    });
    set("seekforward", (details) => {
      const el = audioRef.current;
      if (el) el.currentTime = clampSeek((el.currentTime || 0) + (details.seekOffset || 15));
    });
    set("seekto", (details) => {
      const el = audioRef.current;
      if (el && typeof details.seekTime === "number") el.currentTime = clampSeek(details.seekTime);
    });

    return () => {
      // Release handlers when this player unmounts so a stale lock-screen widget
      // can't drive a torn-down <audio>.
      (["play", "pause", "seekbackward", "seekforward", "seekto"] as MediaSessionAction[]).forEach((a) => set(a, null));
    };
  }, [episode.id, isPreviewLocked]);

  /* Reflect play/pause state to the OS widget. */
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.playbackState = isPlaying ? "playing" : "paused";
  }, [isPlaying]);

  /* Report playback position so the lock-screen scrubber tracks progress. */
  const updatePositionState = () => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
    const el = audioRef.current;
    const d = el?.duration;
    if (!el || !Number.isFinite(d) || !d || d <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration: d,
        position: Math.min(el.currentTime, d),
        playbackRate: el.playbackRate || 1,
      });
    } catch {
      /* Ignore invalid-state races (e.g. duration changing mid-call). */
    }
  };

  /* Attach HLS when the source changes. */
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !src) return;

    setIsLoading(true);
    setProgress(0);
    setPreviewEnded(false);
    /* A new source means a new chance to resume; `onLoadedMetadata` fires once
       per attach and this flag keeps it to one seek per source. */
    resumeAppliedRef.current = false;

    // Use native HLS ONLY on Apple/WebKit, where it truly works and where hls.js
    // trips CORS on Mux chunks and OOM-crashes iOS. Everywhere else, native
    // canPlayType("...mpegurl") lies: desktop/Android Chrome return "maybe" but
    // fail to decode the .m3u8 (MEDIA_ERR_SRC_NOT_SUPPORTED → the player hangs at
    // 0:00), so those must go through hls.js (MSE).
    if (el.canPlayType("application/vnd.apple.mpegurl") && isAppleSafari()) {
      el.src = src;
      el.addEventListener("loadedmetadata", () => setIsLoading(false), { once: true });
    } else if (Hls.isSupported()) {
      const hls = new Hls(videoHlsConfig);
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(el);
      hls.on(Hls.Events.MANIFEST_PARSED, () => setIsLoading(false));
    } else if (el.canPlayType("application/vnd.apple.mpegurl")) {
      // Last resort: a non-Apple engine that only offers native HLS.
      el.src = src;
      el.addEventListener("loadedmetadata", () => setIsLoading(false), { once: true });
    } else {
      setIsLoading(false);
    }

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
  }, [src]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (previewEnded) return onUpgrade();
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  const skip = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    const next = Math.max(0, (el.currentTime || 0) + delta);
    el.currentTime = isPreviewLocked ? Math.min(next, cap) : next;
  };

  /* Commit a scrubbed position to the media element (on drag release / click). */
  const commitSeek = (raw: number) => {
    const t = Math.min(Math.max(0, raw), seekMax);
    const el = audioRef.current;
    if (el) el.currentTime = t;
    setProgress(t);
    if (isPreviewLocked && t < cap) setPreviewEnded(false);
  };

  const cycleSpeed = () => {
    const i = (PLAYBACK_SPEEDS as readonly number[]).indexOf(speed);
    setSpeed(PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length]);
  };

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      if (!next && volume === 0) setVolume(0.5);
      return next;
    });
  };

  const effectiveVolume = muted ? 0 : volume;
  const VolIcon = effectiveVolume === 0 ? IconVolume3 : effectiveVolume < 0.5 ? IconVolume2 : IconVolume;

  const ART = "clamp(168px, 52vw, 280px)";

  return (
    <div style={{ ...styles.card, padding: isPhone ? "26px 14px" : "40px 24px", gap: isPhone ? 18 : 26 }}>
      <style>{`
        @keyframes plsSonar { 0% { transform: translate(-50%, -50%) scale(0.72); opacity: 0.55; } 100% { transform: translate(-50%, -50%) scale(1.9); opacity: 0; } }
        @keyframes plsArtPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.035); } }
        @keyframes plsGlowSpin { to { transform: rotate(360deg); } }
      `}</style>

      <audio
        ref={audioRef}
        style={{ display: "none" }}
        onPlaying={() => {
          setIsPlaying(true);
          setIsLoading(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onDurationChange={(e) => {
          setDuration((e.target as HTMLAudioElement).duration);
          updatePositionState();
        }}
        onLoadedMetadata={(e) => {
          /* Pick up where this episode was left. Skipped for a preview-locked
             episode on purpose: the clip is only ~30s, so a stored position
             would land in its final seconds and raise the paywall at once. */
          if (resumeAppliedRef.current || isPreviewLocked) return;
          resumeAppliedRef.current = true;

          const el = e.target as HTMLAudioElement;
          const resumeAt = resume.read(el.duration);

          if (resumeAt !== null) {
            el.currentTime = resumeAt;
            setProgress(resumeAt);
          }
        }}
        onTimeUpdate={(e) => {
          const el = e.target as HTMLAudioElement;
          const t = el.currentTime;
          if (isPreviewLocked && t >= cap) {
            el.pause();
            el.currentTime = cap;
            setProgress(cap);
            setPreviewEnded(true);
            setIsPlaying(false);
            return;
          }
          // While the user is scrubbing, don't let the playhead yank the thumb back.
          if (!scrubbing) setProgress(t);
          updatePositionState();

          /* Remember the position; `track` throttles the writes. */
          resume.track(t);
        }}
      />

      {/* Circular artwork with sonar sound-waves. */}
      <div
        style={{ position: "relative", width: ART, height: ART, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
      >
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
              border: `2px solid rgba(223,181,12,0.55)`,
              transform: "translate(-50%, -50%)",
              animation: `plsSonar 2.8s ease-out ${i * 0.9}s infinite`,
              animationPlayState: isPlaying ? "running" : "paused",
              opacity: isPlaying ? undefined : 0,
              // Decorative only — never intercept clicks. When scaled to 1.9× the
              // ring's box reaches over the scrubber/transport and would otherwise
              // eat their pointer events (freezing the controls, esp. when paused).
              pointerEvents: "none",
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            width: "112%",
            height: "112%",
            borderRadius: "50%",
            background: `conic-gradient(from 0deg, transparent 0deg, rgba(223,181,12,0.5) 120deg, transparent 260deg)`,
            filter: "blur(8px)",
            animation: "plsGlowSpin 9s linear infinite",
            animationPlayState: isPlaying ? "running" : "paused",
            pointerEvents: "none",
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
            border: `4px solid ${GOLD}`,
            background: "#1a1020",
            boxShadow: "0 0 44px rgba(223,181,12,0.4)",
            position: "relative",
            zIndex: 2,
            animation: isPlaying ? "plsArtPulse 3.4s ease-in-out infinite" : "none",
          }}
        />
      </div>

      {/* Preview banner. */}
      {previewEnded && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", maxWidth: 520 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Forhåndsvisningen er slut</div>
            <div style={{ fontSize: 12, opacity: 0.6 }}>Bliv medlem for at høre hele afsnittet.</div>
          </div>
          <button
            type="button"
            onClick={onUpgrade}
            style={{
              background: GOLD,
              color: "#0D0013",
              border: "none",
              borderRadius: 3,
              padding: "10px 18px",
              fontWeight: 700,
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

      {/* Progress. */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", maxWidth: 520 }}>
        <span style={styles.time}>{fmt(progress)}</span>
        <input
          type="range"
          min={0}
          max={seekMax}
          step={1}
          value={Math.min(progress, seekMax)}
          onPointerDown={() => setScrubbing(true)}
          onChange={(e) => {
            // Move the thumb + time label live; the actual seek is committed on
            // release so the playhead's timeupdate can't fight the drag.
            const t = Math.min(Number(e.target.value), seekMax);
            setProgress(t);
            if (isPreviewLocked && t < cap) setPreviewEnded(false);
          }}
          onPointerUp={(e) => {
            commitSeek(Number((e.currentTarget as HTMLInputElement).value));
            setScrubbing(false);
          }}
          // Safety nets so `scrubbing` can never stick (which would freeze the bar):
          onLostPointerCapture={(e) => {
            commitSeek(Number((e.currentTarget as HTMLInputElement).value));
            setScrubbing(false);
          }}
          onBlur={() => setScrubbing(false)}
          onKeyUp={(e) => commitSeek(Number((e.currentTarget as HTMLInputElement).value))}
          style={{ flex: 1, accentColor: GOLD, cursor: "pointer" }}
          aria-label="Søgning"
        />
        <span style={styles.time}>{fmt(seekMax)}</span>
      </div>

      {/* Transport. Mobile-first: tighter gaps + smaller play button on phones. */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexWrap: "wrap",
          rowGap: 12,
          gap: isPhone ? 8 : 20,
          width: "100%",
          maxWidth: 520,
        }}
      >
        <button type="button" onClick={cycleSpeed} aria-label="Afspilningshastighed" style={styles.speedBtn}>
          {`${speed}×`}
        </button>
        <button type="button" onClick={() => skip(-15)} aria-label="15 sekunder tilbage" style={styles.iconBtn}>
          <IconRewindBackward15 size={isPhone ? 26 : 30} color={GOLD_SOFT} />
        </button>
        <button
          type="button"
          onClick={togglePlay}
          aria-label={previewEnded ? "Bliv medlem" : isPlaying ? "Pause" : "Afspil"}
          style={{ ...styles.playBtn, width: isPhone ? 62 : 74, height: isPhone ? 62 : 74 }}
        >
          {previewEnded ? (
            "🔒"
          ) : isLoading ? (
            "…"
          ) : isPlaying ? (
            <IconPlayerPauseFilled size={isPhone ? 24 : 28} color="#130019" />
          ) : (
            <IconPlayerPlayFilled size={isPhone ? 24 : 28} color="#130019" />
          )}
        </button>
        <button type="button" onClick={() => skip(15)} aria-label="15 sekunder frem" style={styles.iconBtn}>
          <IconRewindForward15 size={isPhone ? 26 : 30} color={GOLD_SOFT} />
        </button>

        {/* Volume — mute toggle always; the slider is desktop-only (phones use
            hardware volume, and dropping it keeps the transport on one row). */}
        <div style={styles.volumeGroup}>
          <button type="button" onClick={toggleMute} aria-label="Lyd til/fra" style={styles.iconBtn}>
            <VolIcon size={22} color={GOLD_SOFT} />
          </button>
          {!isPhone && (
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={effectiveVolume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                setMuted(v === 0);
              }}
              style={styles.volumeRange}
              aria-label="Lydstyrke"
            />
          )}
        </div>
      </div>
    </div>
  );
};

const styles: Record<string, CSSProperties> = {
  card: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 26,
    padding: "40px 24px",
    borderRadius: 18,
    background: "radial-gradient(120% 90% at 50% 0%, #1D1029 0%, #120019 62%)",
    border: "1px solid rgba(255,255,255,0.08)",
    color: "#FAF9FB",
    boxSizing: "border-box",
  },
  time: { fontFamily: "Inter", fontSize: 12, opacity: 0.7, fontVariantNumeric: "tabular-nums" },
  speedBtn: {
    minWidth: 46,
    height: 40,
    border: "1px solid rgba(223,181,12,0.5)",
    borderRadius: 20,
    background: "transparent",
    color: GOLD_SOFT,
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 700,
    fontVariantNumeric: "tabular-nums",
  },
  iconBtn: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
    border: "none",
    background: "transparent",
    cursor: "pointer",
  },
  iconBtnSmall: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 34,
    height: 34,
    border: "none",
    background: "transparent",
    cursor: "pointer",
    padding: 0,
  },
  volumeGroup: {
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  volumeRange: {
    width: 68,
    accentColor: GOLD,
    cursor: "pointer",
  },
  playBtn: {
    width: 74,
    height: 74,
    borderRadius: "50%",
    border: "none",
    background: "radial-gradient(circle at 34% 28%, #F4D77A 0%, #DFB50C 56%, #B8930A 100%)",
    boxShadow: "0 0 0 1px rgba(244,215,122,0.7), 0 6px 26px rgba(223,181,12,0.55)",
    color: "#130019",
    cursor: "pointer",
    fontSize: 28,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
};
