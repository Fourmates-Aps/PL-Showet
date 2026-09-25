import { useCallback, useEffect, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web player, which styles primitives directly.
import { Image, Pressable, Text, useWindowDimensions, View } from "react-native";
import Video, { VideoRef } from "react-native-video";
import Slider from "@react-native-community/slider";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from "react-native-reanimated";
import {
  IconLock,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconRewindBackward15,
  IconRewindForward15,
  IconVolume,
  IconVolume3,
} from "@tabler/icons-react-native";
import { StyleSheet } from "react-native-unistyles";
import { PLAYBACK_SPEEDS } from "@/redux/mediaPlayer.slice";
import type { Episode } from "@/types/Content";
import { previewSeconds, resolvePlayback } from "@/utils/getPlaybackUri";
import { episodeImage } from "@/utils/muxImage";

/**
 * Native twin of `PodcastAudioPlayer.web.tsx` — the circular podcast player the
 * website opens for signed-out visitors on /oplev-podcasts.
 *
 * Same behaviour as the site, rebuilt on native primitives:
 *   • circular artwork with sonar rings, a sweeping gold arc and a slow pulse,
 *     all running only while audio plays;
 *   • hh:mm:ss seek row, then speed · −15 · play · +15 · mute;
 *   • premium episodes play only their short public preview clip, then show the paywall.
 *
 * Deliberate differences, all forced by the platform:
 *   • No volume slider. The site already drops it below 600px because phones have
 *     hardware volume; every phone is below 600px, so only the mute toggle stays.
 *   • The web glow is a blurred conic gradient. Views cannot blur natively, so it
 *     is a rotating gold arc with a soft shadow — same sweep, same timing.
 *
 * Opens paused, like the site: the audio card invites a tap on play, whereas the
 * video overlay starts on its own.
 *
 * A premium episode now resolves to its own preview asset — a separate ~30s clip
 * that simply does not contain the rest of the episode — so the cap below only
 * decides when the paywall appears. The boundary is the file, not the timer.
 */

const GOLD = "#DFB50C";
const GOLD_SOFT = "#F4D77A";
const CLOUD = "#FAF9FB";
const INK = "#130019";
/** hh:mm:ss with padded segments — the web audio player's format. */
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
  /** Members stream in full; otherwise premium episodes stop at the 30s preview. */
  entitled: boolean;
  onUpgrade: () => void;
}

/* ── Artwork decoration ─────────────────────────────────────────────────────── */

/** One sonar ring: grows from 0.72× to 1.9× while fading out, on a loop. */
const SonarRing = ({ size, delay }: { size: number; delay: number }) => {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: 2800, easing: Easing.out(Easing.quad) }), -1, false));
    return () => cancelAnimation(t);
  }, [delay, t]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - t.value),
    transform: [{ scale: 0.72 + 1.18 * t.value }],
  }));

  return <Animated.View pointerEvents="none" style={[styles.ring, { width: size, height: size, borderRadius: size / 2 }, style]} />;
};

export const PodcastAudioPlayer = ({ episode, entitled, onUpgrade }: Props) => {
  const videoRef = useRef<VideoRef>(null);
  const { width } = useWindowDimensions();

  const [wantsPlay, setWantsPlay] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);
  const scrubbingRef = useRef(false);

  const cap = previewSeconds(episode);
  const isPreviewLocked = !entitled && !!episode.premium;
  const seekMax = isPreviewLocked ? cap : duration || 0;
  const artwork = episodeImage(episode);
  /* Signed-out visitors, so no token: a premium episode resolves to its short
     public preview clip, which is all this player can ever reach. The cap below
     is now only about when to show the paywall — the file itself is the limit. */
  const playback = resolvePlayback(episode, { video: false, entitled });
  const uri = playback.url;
  /* No preview to play (a premium episode whose clip hasn't been built yet):
     go straight to the paywall rather than staring at a player that can't move. */
  const showPaywall = previewEnded || (playback.mode === "unavailable" && isPreviewLocked);

  /* The site's `clamp(168px, 52vw, 280px)`. */
  const art = Math.round(Math.min(280, Math.max(168, width * 0.52)));
  const isPlaying = wantsPlay && !isLoading;

  /* Stop when the screen loses focus, as the web player does on blur, so a
     backgrounded page can never keep talking over the next one. */
  useFocusEffect(
    useCallback(() => {
      return () => setWantsPlay(false);
    }, []),
  );

  /* ── Artwork motion, only while playing ───────────────────────────────────── */
  const pulse = useSharedValue(1);
  const spin = useSharedValue(0);

  useEffect(() => {
    if (isPlaying) {
      pulse.value = withRepeat(withTiming(1.035, { duration: 1700, easing: Easing.inOut(Easing.ease) }), -1, true);
      spin.value = withRepeat(withTiming(spin.value + 360, { duration: 9000, easing: Easing.linear }), -1, false);
    } else {
      /* Freeze in place rather than snapping back — the web's paused play-state. */
      cancelAnimation(pulse);
      cancelAnimation(spin);
      pulse.value = withTiming(1, { duration: 200 });
    }
  }, [isPlaying, pulse, spin]);

  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));

  /* ── Transport ────────────────────────────────────────────────────────────── */
  const seekTo = (raw: number) => {
    const t = Math.min(Math.max(0, raw), seekMax || raw);
    videoRef.current?.seek(t);
    setProgress(t);
    if (isPreviewLocked && t < cap) setPreviewEnded(false);
  };

  const togglePlay = () => {
    if (showPaywall) return onUpgrade();
    setWantsPlay((p) => !p);
  };

  const skip = (delta: number) => {
    const next = Math.max(0, progress + delta);
    seekTo(isPreviewLocked ? Math.min(next, cap) : next);
  };

  const cycleSpeed = () => {
    const i = (PLAYBACK_SPEEDS as readonly number[]).indexOf(speed);
    setSpeed(PLAYBACK_SPEEDS[(i + 1) % PLAYBACK_SPEEDS.length]);
  };

  const VolIcon = muted ? IconVolume3 : IconVolume;

  return (
    <View style={styles.card}>
      <LinearGradient
        colors={["#1D1029", "#120019"]}
        locations={[0, 0.62]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Audio only — the element is present for playback and never shown, the same
          way the members' player hosts its audio. */}
      <Video
        ref={videoRef}
        source={uri ? { uri } : undefined}
        paused={!wantsPlay}
        rate={speed}
        muted={muted}
        style={styles.hiddenMedia}
        ignoreSilentSwitch="ignore"
        playInBackground
        playWhenInactive
        progressUpdateInterval={250}
        onLoad={(e) => {
          setDuration(e.duration);
          setIsLoading(false);
        }}
        onBuffer={(e) => setIsLoading(e.isBuffering)}
        onProgress={(e) => {
          const t = e.currentTime;
          if (isPreviewLocked && t >= cap) {
            videoRef.current?.seek(cap);
            setWantsPlay(false);
            setProgress(cap);
            setPreviewEnded(true);
            return;
          }
          /* While dragging, the playhead must not yank the thumb back. */
          if (!scrubbingRef.current) setProgress(t);
        }}
        onEnd={() => setWantsPlay(false)}
        onError={() => setIsLoading(false)}
      />

      {/* Circular artwork with sonar rings. */}
      <View style={[styles.artWrap, { width: art, height: art }]}>
        {isPlaying && [0, 900, 1800].map((delay) => <SonarRing key={delay} size={art} delay={delay} />)}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glowArc,
            { width: art * 1.12, height: art * 1.12, borderRadius: (art * 1.12) / 2, opacity: isPlaying ? 1 : 0 },
            spinStyle,
          ]}
        />
        <Animated.View style={[{ width: art, height: art }, pulseStyle]}>
          <Image source={{ uri: artwork }} style={[styles.artImage, { borderRadius: art / 2 }]} resizeMode="cover" />
        </Animated.View>
      </View>

      {/* Preview banner. */}
      {showPaywall && (
        <View style={styles.previewRow}>
          {/* IAP disabled: prompt and button commented out. The banner still
              states the preview ended, which is a fact about playback. */}
          <View style={styles.previewCopy}>
            <Text style={styles.previewTitle}>Forhåndsvisningen er slut</Text>
            {/* <Text style={styles.previewSub}>Bliv medlem for at høre hele afsnittet.</Text> */}
          </View>
          {/* <Pressable style={styles.previewBtn} onPress={onUpgrade} accessibilityRole="button">
            <Text style={styles.previewBtnText}>BLIV MEDLEM</Text>
          </Pressable> */}
        </View>
      )}

      {/* Progress. */}
      <View style={styles.progressRow}>
        <Text style={styles.time}>{fmt(progress)}</Text>
        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={Math.max(seekMax, 1)}
          value={Math.min(progress, seekMax)}
          minimumTrackTintColor={GOLD}
          maximumTrackTintColor="rgba(250,249,251,0.22)"
          thumbTintColor={GOLD}
          onSlidingStart={() => {
            scrubbingRef.current = true;
          }}
          onValueChange={(v) => {
            setProgress(v);
            if (isPreviewLocked && v < cap) setPreviewEnded(false);
          }}
          onSlidingComplete={(v) => {
            seekTo(v);
            scrubbingRef.current = false;
          }}
          accessibilityLabel="Søgning"
        />
        <Text style={styles.time}>{fmt(seekMax)}</Text>
      </View>

      {/* Transport. */}
      <View style={styles.transport}>
        <Pressable onPress={cycleSpeed} style={styles.speedBtn} accessibilityLabel="Afspilningshastighed">
          <Text style={styles.speedText}>{`${speed}×`}</Text>
        </Pressable>
        <Pressable onPress={() => skip(-15)} style={styles.iconBtn} accessibilityLabel="15 sekunder tilbage">
          <IconRewindBackward15 size={26} color={GOLD_SOFT} />
        </Pressable>
        <Pressable
          onPress={togglePlay}
          style={styles.playBtn}
          accessibilityRole="button"
          accessibilityLabel={showPaywall ? "Bliv medlem" : isPlaying ? "Pause" : "Afspil"}
        >
          <LinearGradient
            colors={["#F4D77A", "#DFB50C", "#B8930A"]}
            locations={[0, 0.56, 1]}
            start={{ x: 0.3, y: 0.2 }}
            end={{ x: 0.85, y: 1 }}
            style={[StyleSheet.absoluteFillObject, { borderRadius: 31 }]}
          />
          {showPaywall ? (
            <IconLock size={22} color={INK} />
          ) : wantsPlay ? (
            <IconPlayerPauseFilled size={24} color={INK} />
          ) : (
            <IconPlayerPlayFilled size={24} color={INK} />
          )}
        </Pressable>
        <Pressable onPress={() => skip(15)} style={styles.iconBtn} accessibilityLabel="15 sekunder frem">
          <IconRewindForward15 size={26} color={GOLD_SOFT} />
        </Pressable>
        <Pressable onPress={() => setMuted((m) => !m)} style={styles.iconBtn} accessibilityLabel="Lyd til/fra">
          <VolIcon size={22} color={GOLD_SOFT} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    gap: 18,
    paddingVertical: 26,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    overflow: "hidden",
  },
  hiddenMedia: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
  },

  artWrap: { alignItems: "center", justifyContent: "center" },
  ring: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "rgba(223,181,12,0.55)",
  },
  glowArc: {
    position: "absolute",
    borderWidth: 3,
    borderColor: "transparent",
    borderTopColor: "rgba(223,181,12,0.55)",
    borderRightColor: "rgba(223,181,12,0.22)",
    boxShadow: "0 0 18px rgba(223,181,12,0.35)",
  },
  artImage: {
    width: "100%",
    height: "100%",
    borderWidth: 4,
    borderColor: GOLD,
    backgroundColor: "#1a1020",
    boxShadow: "0 0 44px rgba(223,181,12,0.4)",
  },

  previewRow: { flexDirection: "row", alignItems: "center", gap: 12, width: "100%", maxWidth: 520 },
  previewCopy: { flex: 1, minWidth: 0 },
  previewTitle: { fontFamily: "InterBold", fontSize: 14, color: CLOUD },
  previewSub: { fontFamily: "Inter", fontSize: 12, color: "rgba(250,249,251,0.6)", marginTop: 2 },
  previewBtn: { backgroundColor: GOLD, borderRadius: 3, paddingVertical: 10, paddingHorizontal: 18 },
  previewBtnText: { fontFamily: "InterBold", fontSize: 12, letterSpacing: 1, color: "#0D0013" },

  progressRow: { flexDirection: "row", alignItems: "center", gap: 12, width: "100%", maxWidth: 520 },
  slider: { flex: 1, height: 32 },
  time: { fontFamily: "Inter", fontSize: 12, color: "rgba(250,249,251,0.7)", fontVariant: ["tabular-nums"] },

  transport: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 8,
    width: "100%",
    maxWidth: 520,
  },
  speedBtn: {
    minWidth: 46,
    height: 40,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: "rgba(223,181,12,0.5)",
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  speedText: { fontFamily: "InterBold", fontSize: 13, color: GOLD_SOFT, fontVariant: ["tabular-nums"] },
  iconBtn: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  playBtn: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 0 0 1px rgba(244,215,122,0.7), 0 6px 26px rgba(223,181,12,0.55)",
  },
});
