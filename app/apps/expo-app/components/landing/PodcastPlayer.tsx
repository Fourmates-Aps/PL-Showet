import Hls from 'hls.js';
import { CSSProperties, useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { IconRewindBackward15, IconRewindForward15 } from '@tabler/icons-react-native';
import { Episode } from '@/types/Content';
import { PLAYBACK_SPEEDS } from '@/redux/mediaPlayer.slice';
import { isAppleSafari } from '@/utils/isAppleSafari';
import { episodeImage } from '@/utils/muxImage';
import { resolvePlayback } from '@/utils/getPlaybackUri';
import { useResumePosition } from '@/utils/useResumePosition';

/** Free preview length (seconds) for premium episodes on the public route. */
const PREVIEW_SECONDS = 30;

/** Below this width the single control row can't fit; the dock stacks instead. */
const NARROW_BP = 720;

const fmt = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const goToPricing = () => router.push('/priser');

interface PodcastPlayerProps {
  episode: Episode;
  onClose: () => void;
}

/**
 * Public, web-only podcast player. Free episodes play in full; premium episodes
 * play a {@link PREVIEW_SECONDS}s preview and then surface a membership paywall.
 * NOTE: Mux streams are public, so the preview cap is a client-side UX gate — not
 * DRM. Real enforcement would need signed Mux playback + a token endpoint.
 */
export const PodcastPlayer = ({ episode, onClose }: PodcastPlayerProps) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [previewEnded, setPreviewEnded] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [isNarrow, setIsNarrow] = useState(() => typeof window !== 'undefined' && window.innerWidth < NARROW_BP);

  // Reflow the dock: one row on desktop, stacked (info / seek / transport) on
  // mobile so no control ever overflows the screen edge.
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < NARROW_BP);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isPreview = !!episode.premium;

  /* Resume where this episode was left. A preview opts out: the clip is 30s, so
     a stored position would sit at its end and raise the paywall immediately. */
  const resume = useResumePosition(episode.id, !isPreview);
  /* One seek per attach: `loadedmetadata` can fire more than once. */
  const resumeAppliedRef = useRef(false);

  useEffect(() => {
    return () => resume.flush();
  }, [resume]);
  /* Signed-out surface: premium resolves to its public preview clip, never the full
     episode's public id (which is revoked once previews are in place). */
  const src = resolvePlayback(episode, { video: false, entitled: false }).url;
  const artwork = episodeImage(episode);
  const seekMax = isPreview ? PREVIEW_SECONDS : duration || 0;

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    setPreviewEnded(false);
    setProgress(0);
    setIsLoading(true);

    // Use native HLS ONLY on Apple/WebKit, where it truly works and where hls.js
    // trips CORS on Mux chunks and OOM-crashes iOS. Everywhere else, native
    // canPlayType("...mpegurl") lies: desktop/Android Chrome return "maybe" but
    // fail to decode the .m3u8 (the player hangs), so they must use hls.js (MSE).
    if (el.canPlayType('application/vnd.apple.mpegurl') && isAppleSafari()) {
      el.src = src;
    } else if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(el);
    } else if (el.canPlayType('application/vnd.apple.mpegurl')) {
      // Last resort: a non-Apple engine that only offers native HLS.
      el.src = src;
    }

    void el.play().catch(() => {
      /* Autoplay may be blocked until a gesture — user can hit play. */
    });

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episode.id, src]);

  // Apply the playback rate (resets to 1 on each new source, so re-apply per episode).
  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed, episode.id]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (previewEnded) {
      goToPricing();
      return;
    }
    if (el.paused) void el.play().catch(() => {});
    else el.pause();
  };

  const skip = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    onSeek((el.currentTime || 0) + delta);
  };

  const cycleSpeed = () => {
    const i = PLAYBACK_SPEEDS.indexOf(speed as (typeof PLAYBACK_SPEEDS)[number]);
    setSpeed(PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length]);
  };

  const handleTimeUpdate = () => {
    const el = audioRef.current;
    if (!el) return;
    const t = el.currentTime;

    if (isPreview && t >= PREVIEW_SECONDS) {
      el.pause();
      el.currentTime = PREVIEW_SECONDS;
      setProgress(PREVIEW_SECONDS);
      setPreviewEnded(true);
      setIsPlaying(false);
      return;
    }
    setProgress(t);
    /* Remember the position; `track` throttles the writes. */
    resume.track(t);
  };

  const onSeek = (value: number) => {
    const el = audioRef.current;
    if (!el) return;
    const clamped = isPreview ? Math.min(value, PREVIEW_SECONDS) : value;
    el.currentTime = clamped;
    setProgress(clamped);
    if (isPreview && clamped < PREVIEW_SECONDS) setPreviewEnded(false);
  };

  return (
    <div style={styles.dock}>
      <audio
        ref={audioRef}
        onPlaying={() => {
          setIsPlaying(true);
          setIsLoading(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onLoadedMetadata={(e) => {
          const el = e.target as HTMLAudioElement;
          setDuration(el.duration);

          if (resumeAppliedRef.current) return;
          resumeAppliedRef.current = true;

          const resumeAt = resume.read(el.duration);
          if (resumeAt !== null) {
            el.currentTime = resumeAt;
            setProgress(resumeAt);
          }
        }}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => setIsPlaying(false)}
      />

      {previewEnded && (
        <div style={styles.paywall}>
          <div style={styles.paywallText}>
            <div style={styles.paywallTitle}>Forhåndsvisningen er slut</div>
            <div style={styles.paywallSub}>
              Bliv medlem for at høre hele afsnittet — og alt det andet premium-indhold.
            </div>
          </div>
          <button type="button" onClick={goToPricing} style={styles.paywallBtn}>
            BLIV MEDLEM
          </button>
        </div>
      )}

      {renderBar()}
    </div>
  );

  function renderBar() {
    const art = <img src={artwork} alt="" width={44} height={44} style={styles.art} />;

    const meta = (
      <div style={styles.meta}>
        <div style={styles.title}>{episode.title}</div>
        <div style={styles.sub}>{isPreview ? 'FORHÅNDSVISNING · 30 SEK' : (episode.tag ?? 'PODCAST')}</div>
      </div>
    );

    const skipBack = (
      <button type="button" onClick={() => skip(-15)} aria-label="15 sekunder tilbage" style={styles.skipBtn}>
        <IconRewindBackward15 size={22} color="#FAF9FB" />
      </button>
    );

    const play = (
      <button type="button" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Afspil'} style={styles.playBtn}>
        {isLoading ? '…' : previewEnded ? '🔒' : isPlaying ? '❚❚' : '►'}
      </button>
    );

    const skipFwd = (
      <button type="button" onClick={() => skip(15)} aria-label="15 sekunder frem" style={styles.skipBtn}>
        <IconRewindForward15 size={22} color="#FAF9FB" />
      </button>
    );

    const speedBtn = (
      <button type="button" onClick={cycleSpeed} aria-label="Afspilningshastighed" style={styles.speedBtn}>
        {`${speed}×`}
      </button>
    );

    const seek = (
      <div style={styles.seekRow}>
        <span style={styles.time}>{fmt(progress)}</span>
        <input
          type="range"
          min={0}
          max={seekMax}
          step={1}
          value={Math.min(progress, seekMax)}
          onChange={(e) => onSeek(Number(e.target.value))}
          style={styles.range}
          aria-label="Søgning"
        />
        <span style={styles.time}>{fmt(seekMax)}</span>
      </div>
    );

    const closeBtn = (
      <button type="button" onClick={onClose} aria-label="Luk afspiller" style={styles.closeBtn}>
        ✕
      </button>
    );

    if (isNarrow) {
      // Stacked: info row, then seek, then centred transport — nothing overflows.
      return (
        <div style={styles.barNarrow}>
          <div style={styles.infoRow}>
            <div style={styles.infoLeft}>
              {art}
              {meta}
            </div>
            {closeBtn}
          </div>
          {seek}
          <div style={styles.transportRow}>
            {skipBack}
            {play}
            {skipFwd}
            {speedBtn}
          </div>
        </div>
      );
    }

    return (
      <div style={styles.bar}>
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

const styles: Record<string, CSSProperties> = {
  dock: {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
    background: '#0D0013',
    borderTop: '1px solid #2a1f33',
    color: '#FAF9FB',
    boxShadow: '0 -8px 24px rgba(0,0,0,0.45)',
    display: 'flex',
    flexDirection: 'column',
  },
  paywall: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '14px 16px',
    maxWidth: 900,
    width: '100%',
    margin: '0 auto',
    boxSizing: 'border-box',
    borderBottom: '1px solid #2a1f33',
    flexWrap: 'wrap',
  },
  paywallText: { minWidth: 0, flex: 1 },
  paywallTitle: { fontFamily: 'Anton', fontSize: 16, letterSpacing: 0.3 },
  paywallSub: { fontSize: 13, opacity: 0.6, marginTop: 2 },
  paywallBtn: {
    background: '#D0AE55',
    color: '#0D0013',
    border: 'none',
    borderRadius: 3,
    padding: '11px 20px',
    fontWeight: 700,
    fontSize: 12,
    letterSpacing: 1,
    cursor: 'pointer',
    flexShrink: 0,
  },
  bar: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    padding: '10px 16px',
    maxWidth: 900,
    width: '100%',
    margin: '0 auto',
    boxSizing: 'border-box',
  },
  barNarrow: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    padding: '10px 14px calc(10px + env(safe-area-inset-bottom))',
    width: '100%',
    margin: '0 auto',
    boxSizing: 'border-box',
  },
  infoRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    width: '100%',
  },
  infoLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
    flex: 1,
  },
  transportRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  art: { borderRadius: 8, objectFit: 'cover', background: '#1a1020', flexShrink: 0 },
  meta: { minWidth: 0, flex: '0 1 220px' },
  title: {
    fontWeight: 700,
    fontSize: 14,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  sub: { fontSize: 11, opacity: 0.6, letterSpacing: 0.5 },
  playBtn: {
    width: 44,
    height: 44,
    borderRadius: '50%',
    border: 'none',
    background: '#D0AE55',
    color: '#130019',
    cursor: 'pointer',
    fontSize: 18,
    flexShrink: 0,
  },
  skipBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    border: 'none',
    background: 'transparent',
    color: '#FAF9FB',
    cursor: 'pointer',
    flexShrink: 0,
  },
  speedBtn: {
    minWidth: 40,
    height: 30,
    border: '1px solid rgba(255,255,255,0.22)',
    borderRadius: 15,
    background: 'transparent',
    color: '#FAF9FB',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 700,
    flexShrink: 0,
    fontVariantNumeric: 'tabular-nums',
  },
  seekRow: { display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 120 },
  time: { fontSize: 12, opacity: 0.7, fontVariantNumeric: 'tabular-nums' },
  range: { flex: 1, accentColor: '#D0AE55', cursor: 'pointer' },
  closeBtn: {
    background: 'transparent',
    border: 'none',
    color: '#FAF9FB',
    opacity: 0.6,
    cursor: 'pointer',
    fontSize: 20,
    flexShrink: 0,
  },
};
