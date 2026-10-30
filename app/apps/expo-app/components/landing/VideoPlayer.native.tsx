// const videoId = episode.video_playback_id || episode.playback_id; // unused before this change too  // const videoId = episode.video_playback_id || episode.playback_id; // already unused before this change
import { useCallback, useEffect, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web overlay, which styles primitives directly.
import { Image, Modal, Pressable, Text, View } from "react-native";
import Video, { VideoRef } from "react-native-video";
import Slider from "@react-native-community/slider";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router"; // `router` dropped with the commented-out pricing link
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import {
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconRewindBackward10,
  IconRewindForward10,
  IconVolume,
  IconVolume3,
  IconX,
} from "@tabler/icons-react-native";
import { StyleSheet } from "react-native-unistyles";
import { PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import { useResumePosition } from "@/utils/useResumePosition";
import type { Episode } from "@/types/Content";
import { previewSeconds, resolvePlayback } from "@/utils/getPlaybackUri";
import { antonLineBox } from "@/utils/antonLineBox";
import { episodeImage } from "@/utils/muxImage";

/**
 * Native twin of `VideoPlayer.tsx` — the full-screen video overlay the website
 * opens for signed-out visitors on /oplev-podcasts. `VideoPlayer.tsx` is
 * DOM-only (hls.js, <video>) and is never bundled natively; this file is only
 * ever imported by the native Podcasts page.
 *
 * Kept from the site: dark backdrop, 16:9 stage, branded crest loader, centre
 * play button, top bar (title + FORHÅNDSVISNING / tag + close), bottom bar
 * (seek, play, ±10s, mute, time, speed), the 30-second premium preview with its
 * paywall, and the "can't play yet" state with retry — which also tells the page
 * to fall back to the episode's audio.
 *
 * Left out, because a phone has no use for them: the hover volume slider
 * (hardware volume), picture-in-picture, the browser fullscreen API and keyboard
 * shortcuts. Speed cycles on tap rather than opening the site's dropdown menu —
 * the same interaction the site's own audio player uses.
 *
 * Presented in a React Native `Modal` so it covers the page header and the
 * status bar on both platforms, and Android's back button closes it.
 *
 * A premium episode resolves to its own preview asset — a separate ~30s clip that
 * does not contain the rest of the episode — so the cap only decides when the
 * paywall appears. The boundary is the file, not the timer.
 */

const ACCENT = "#DFB50C";
const CLOUD = "#FAF9FB";
const CREST = require("@/assets/images/pllogo.png");

/** m:ss, or h:mm:ss past the hour — the web overlay's format. */
const fmt = (input: number) => {
  const s = Number.isFinite(input) && input > 0 ? input : 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? `${h}:` : ""}${mm}:${String(sec).padStart(2, "0")}`;
};

interface VideoPlayerProps {
  episode: Episode;
  onClose: () => void;
  /** Without it, premium episodes resolve to their short public preview clip. */
  entitled?: boolean;
  /** Called when the stream can't load, so the page can fall back to audio. */
  onError?: () => void;
  /**
   * Render inline instead of inside a `Modal`, for the public player screen,
   * which is a real route and supplies its own ground and close button.
   *
   * Only the outermost wrapper and the tap-anywhere-to-close layer change.
   * Everything below — the `<Video>`, `onProgress` and its 30-second preview
   * cap, the paywall state and the error/fallback path — is untouched, because
   * that cap is the only thing keeping premium video from a signed-out visitor.
   */
  embedded?: boolean;
}

/** The site's crest-in-a-sweeping-ring buffering loader. */
const Loader = () => {
  const spin = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    spin.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false);
    pulse.value = withRepeat(withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }), -1, true);
    return () => {
      cancelAnimation(spin);
      cancelAnimation(pulse);
    };
  }, [spin, pulse]);

  const ringStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: 0.6 + 0.4 * pulse.value,
    transform: [{ scale: 0.92 + 0.08 * pulse.value }],
  }));

  return (
    <View style={styles.loader}>
      <Animated.View style={[styles.loaderRing, ringStyle]} />
      <Animated.Image source={CREST} style={[styles.loaderMark, markStyle]} resizeMode="contain" />
    </View>
  );
};

export const VideoPlayer = ({ episode, onClose, entitled = false, onError, embedded = false }: VideoPlayerProps) => {
  const videoRef = useRef<VideoRef>(null);

  /* The site starts video on open — the overlay is the thing you asked for. */
  const [wantsPlay, setWantsPlay] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const scrubbingRef = useRef(false);

  const cap = previewSeconds(episode);
  const isPreview = !entitled && (!!episode.premium || !!episode.video_premium);
  const seekMax = isPreview ? cap : duration || 0;
  // const videoId = episode.video_playback_id || episode.playback_id; // already unused before this change
  /* Falls back to the preview clip's frame, not the episode's: a premium episode's
     own public playback id stops serving images once it is revoked. */
  const poster = episodeImage(episode, { video: true });
  /* Signed-out visitors, so no token: a premium episode resolves to its short
     public preview clip, which is all this overlay can ever reach. */
  const playback = resolvePlayback(episode, { video: true, entitled });
  const uri = playback.url;
  /* Nothing playable (premium with no clip built yet) — show the paywall rather
     than a stage that never loads. */
  const showPaywall = previewEnded || (playback.mode === "unavailable" && isPreview);
  const isPlaying = wantsPlay && !isLoading;

  /* Resume where this episode was left. A preview opts out: the clip is only a
     few seconds long, so a stored position would sit at its very end and raise
     the paywall the instant the overlay opened. */
  const resume = useResumePosition(episode.id, !isPreview);

  useFocusEffect(
    useCallback(() => {
      return () => {
        setWantsPlay(false);
        /* `track` only writes every few seconds, so capture the exact second
           here rather than rounding back to the last tick. */
        resume.flush();
      };
    }, [resume]),
  );

  const seekTo = (raw: number) => {
    const t = Math.min(Math.max(0, raw), seekMax || raw);
    videoRef.current?.seek(t);
    setCurrent(t);
    if (isPreview && t < cap) setPreviewEnded(false);
  };

  const togglePlay = () => {
    if (showPaywall || loadError) return;
    setWantsPlay((p) => !p);
  };

  const skip = (delta: number) => {
    const next = Math.max(0, current + delta);
    seekTo(isPreview ? Math.min(next, cap) : next);
  };

  const cycleSpeed = () => {
    const i = (PLAYBACK_SPEEDS as readonly number[]).indexOf(speed);
    setSpeed(PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length]);
  };

  /* IAP disabled: nothing navigates to pricing any more.
     Was: `onClose(); router.push("/priser");` */
  // const goToPricing = () => {
  //   onClose();
  //   router.push("/priser");
  // };

  const retry = () => {
    setLoadError(false);
    setIsLoading(true);
    setHasLoaded(false);
    setWantsPlay(true);
    setRetryNonce((n) => n + 1);
  };

  const VolIcon = muted ? IconVolume3 : IconVolume;
  const subtitle = isPreview ? `FORHÅNDSVISNING · ${cap} SEK` : (episode.tag ?? "VIDEO");

  const inner = (
    <View style={[styles.backdrop, embedded && styles.backdropEmbedded]}>
      {/* Tap-anywhere-to-close belongs to the overlay, not to a screen that
            has its own close button. */}
      {!embedded && <Pressable style={StyleSheet.absoluteFillObject} onPress={onClose} accessibilityLabel="Luk" />}

      <View style={styles.stage}>
        {!hasLoaded && <Image source={{ uri: poster }} style={StyleSheet.absoluteFillObject} resizeMode="contain" />}

        <Video
          key={retryNonce}
          ref={videoRef}
          source={uri ? { uri } : undefined}
          paused={!wantsPlay}
          rate={speed}
          muted={muted}
          resizeMode="contain"
          style={StyleSheet.absoluteFillObject}
          ignoreSilentSwitch="ignore"
          progressUpdateInterval={250}
          onLoad={(e) => {
            setDuration(e.duration);
            setIsLoading(false);
            setHasLoaded(true);

            /* Null when there is nothing worth resuming, and the video then
               starts at 0. */
            const resumeAt = resume.read(e.duration);

            if (resumeAt !== null) {
              videoRef.current?.seek(resumeAt);
              setCurrent(resumeAt);
            }
          }}
          onBuffer={(e) => setIsLoading(e.isBuffering)}
          onProgress={(e) => {
            const t = e.currentTime;
            if (isPreview && t >= cap) {
              videoRef.current?.seek(cap);
              setWantsPlay(false);
              setCurrent(cap);
              setPreviewEnded(true);
              return;
            }
            if (!scrubbingRef.current) setCurrent(t);

            /* Remember the position; `track` throttles the writes. */
            resume.track(t);
          }}
          onEnd={() => setWantsPlay(false)}
          onError={() => {
            setIsLoading(false);
            setLoadError(true);
            onError?.();
          }}
        />

        {/* Tapping the picture plays and pauses, as clicking the video does on the site. */}
        <Pressable style={StyleSheet.absoluteFillObject} onPress={togglePlay} accessibilityLabel={isPlaying ? "Pause" : "Afspil"} />

        {isLoading && !showPaywall && !loadError && (
          <View style={styles.center} pointerEvents="none">
            <Loader />
          </View>
        )}

        {!isLoading && !wantsPlay && !showPaywall && !loadError && (
          <View style={styles.center} pointerEvents="box-none">
            <Pressable style={styles.bigPlay} onPress={togglePlay} accessibilityRole="button" accessibilityLabel="Afspil">
              <IconPlayerPlayFilled size={34} color="#0D0013" />
            </Pressable>
          </View>
        )}

        {/* IAP disabled: the prompt and its button are commented out. They were
              still live here after the rest of the sweep, and the button led to
              `/priser`, which now bounces straight back — a control that looked
              broken. The banner still states the preview ended, which is a fact
              about playback rather than a sales prompt. */}
        {showPaywall && (
          <View style={styles.paywall}>
            <Text style={styles.paywallTitle}>Forhåndsvisningen er slut</Text>
            {/* <Text style={styles.paywallSub}>Bliv medlem for at se hele afsnittet — og alt det andet premium-indhold.</Text>
              <Pressable style={styles.paywallBtn} onPress={goToPricing} accessibilityRole="button">
                <Text style={styles.paywallBtnText}>BLIV MEDLEM</Text>
              </Pressable> */}
          </View>
        )}

        {loadError && !showPaywall && (
          <View style={styles.paywall}>
            <Text style={styles.paywallTitle}>Videoen kan ikke afspilles</Text>
            <Text style={styles.paywallSub}>Den bliver stadig behandlet eller er midlertidigt utilgængelig. Prøv igen om lidt.</Text>
            <Pressable style={styles.paywallBtn} onPress={retry} accessibilityRole="button">
              <Text style={styles.paywallBtnText}>PRØV IGEN</Text>
            </Pressable>
          </View>
        )}

        {/* Top scrim: title + close. */}
        <View style={styles.topBar} pointerEvents="box-none">
          <LinearGradient colors={["rgba(0,0,0,0.7)", "rgba(0,0,0,0)"]} style={StyleSheet.absoluteFillObject} pointerEvents="none" />
          <View style={styles.topMeta} pointerEvents="none">
            <Text style={styles.topTitle} numberOfLines={1}>
              {episode.title}
            </Text>
            {!!subtitle && <Text style={styles.topSub}>{subtitle}</Text>}
          </View>
          <Pressable onPress={onClose} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel="Luk">
            <IconX size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Bottom scrim: seek + controls. */}
        <View style={styles.bottomBar} pointerEvents="box-none">
          <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.78)"]} style={StyleSheet.absoluteFillObject} pointerEvents="none" />
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={Math.max(seekMax, 1)}
            value={Math.min(current, seekMax)}
            minimumTrackTintColor={ACCENT}
            maximumTrackTintColor="rgba(255,255,255,0.3)"
            thumbTintColor={ACCENT}
            onSlidingStart={() => {
              scrubbingRef.current = true;
            }}
            onValueChange={(v) => setCurrent(v)}
            onSlidingComplete={(v) => {
              seekTo(v);
              scrubbingRef.current = false;
            }}
            accessibilityLabel="Søgning"
          />
          <View style={styles.controls}>
            <Pressable onPress={togglePlay} style={styles.iconBtn} accessibilityLabel={wantsPlay ? "Pause" : "Afspil"}>
              {wantsPlay ? <IconPlayerPauseFilled size={24} color="#FFFFFF" /> : <IconPlayerPlayFilled size={24} color="#FFFFFF" />}
            </Pressable>
            <Pressable onPress={() => skip(-10)} style={styles.iconBtn} accessibilityLabel="10 sekunder tilbage">
              <IconRewindBackward10 size={22} color="#FFFFFF" />
            </Pressable>
            <Pressable onPress={() => skip(10)} style={styles.iconBtn} accessibilityLabel="10 sekunder frem">
              <IconRewindForward10 size={22} color="#FFFFFF" />
            </Pressable>
            <Pressable onPress={() => setMuted((m) => !m)} style={styles.iconBtn} accessibilityLabel="Lyd til/fra">
              <VolIcon size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.time} numberOfLines={1}>
              {fmt(current)} <Text style={styles.timeSep}>/</Text> {fmt(seekMax)}
            </Text>
            <View style={styles.spacer} />
            <Pressable onPress={cycleSpeed} style={styles.speedBtn} accessibilityLabel="Afspilningshastighed">
              <Text style={styles.speedText}>{speed === 1 ? "1×" : `${speed}×`}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );

  if (embedded) return inner;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {inner}
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(3,0,6,0.88)",
    alignItems: "center",
    justifyContent: "center",
    padding: 8,
  },
  /* On the player screen the route supplies the ground, so the overlay's own
     scrim would only darken it a second time. */
  backdropEmbedded: {
    backgroundColor: "transparent",
  },
  stage: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000",
    borderRadius: 12,
    overflow: "hidden",
  },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },

  loader: { width: 74, height: 74, alignItems: "center", justifyContent: "center" },
  loaderRing: {
    position: "absolute",
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: "rgba(223,181,12,0.12)",
    borderTopColor: ACCENT,
    borderRightColor: ACCENT,
    boxShadow: "0 0 7px rgba(223,181,12,0.45)",
  },
  loaderMark: { width: 34, height: 34 },

  bigPlay: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 4,
    boxShadow: "0 6px 24px rgba(0,0,0,0.4)",
  },

  paywall: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20,
    backgroundColor: "rgba(13,0,19,0.82)",
  },
  paywallTitle: {
    fontFamily: "Anton",
    fontSize: 22,
    lineHeight: 29,
    ...antonLineBox(22, 29),
    color: CLOUD,
    letterSpacing: 0.3,
    textAlign: "center",
  },
  paywallSub: { fontFamily: "Inter", fontSize: 13, lineHeight: 19, color: "rgba(250,249,251,0.65)", maxWidth: 420, textAlign: "center" },
  paywallBtn: { marginTop: 4, backgroundColor: ACCENT, paddingVertical: 11, paddingHorizontal: 24, borderRadius: 999 },
  paywallBtnText: { fontFamily: "InterBold", fontSize: 13, letterSpacing: 1, color: "#0D0013" },

  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 10,
    paddingLeft: 14,
    paddingRight: 4,
    paddingBottom: 26,
  },
  topMeta: { flex: 1, minWidth: 0, paddingTop: 6 },
  topTitle: { fontFamily: "InterSemiBold", fontSize: 15, color: "#FFFFFF" },
  topSub: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1, color: "rgba(255,255,255,0.6)", marginTop: 3 },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 22,
    paddingHorizontal: 6,
    paddingBottom: 2,
  },
  slider: { height: 26, marginHorizontal: 6 },
  controls: { flexDirection: "row", alignItems: "center" },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  time: { fontFamily: "Inter", fontSize: 12, color: "#FFFFFF", marginLeft: 4, fontVariant: ["tabular-nums"], flexShrink: 1 },
  timeSep: { color: "rgba(255,255,255,0.5)" },
  spacer: { flex: 1 },
  speedBtn: {
    minWidth: 40,
    height: 30,
    paddingHorizontal: 8,
    marginRight: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  speedText: { fontFamily: "InterBold", fontSize: 12, color: "#FFFFFF", fontVariant: ["tabular-nums"] },
});
