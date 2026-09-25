import { useEffect } from "react";
import { Image, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";
import { StyleSheet } from "react-native-unistyles";

/**
 * The round artwork disc from the site's expanded player, ported to native.
 *
 * Three effects, all driven by `isPlaying` exactly as the web player drives
 * them, and all with the same geometry and timings so the two look like one
 * product:
 *
 *   sonar    three rings, 2.8s, staggered 0.9s, scale 0.72 -> 1.9 fading out
 *   glow     a soft arc sweeping behind the disc, 9s per turn
 *   pulse    the disc itself breathing, 3.4s, scale 1 -> 1.035
 *
 * The glow is the one thing that could not be copied literally: the site uses a
 * `conic-gradient`, which React Native has no equivalent for (and SVG 1.1 has no
 * sweep gradient either). An arc stroked with a transparent-to-colour linear
 * gradient, rotating, reads the same at this size and needs no new dependency.
 *
 * Honours the OS "reduce motion" setting, like `MembershipCard.native.tsx` —
 * everything still renders, it simply sits still.
 *
 * Purely decorative: it renders artwork and nothing else, and holds no playback
 * state of its own.
 */

const SONAR_MS = 2800;
const SONAR_STAGGER_MS = 900;
const GLOW_MS = 9000;
const PULSE_MS = 3400;

const GOLD = "#DFB50C";

interface ArtworkDiscProps {
  artwork?: string;
  isPlaying: boolean;
  isMember: boolean;
  size: number;
}

const SonarRing = ({ delay, color, active }: { delay: number; color: string; active: boolean }) => {
  const progress = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!active || reducedMotion) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }

    /* The stagger is a delayed start, not a phase offset, so the three rings
       keep their spacing for as long as playback continues. */
    const id = setTimeout(() => {
      progress.value = withRepeat(withTiming(1, { duration: SONAR_MS, easing: Easing.out(Easing.ease) }), -1, false);
    }, delay);

    return () => {
      clearTimeout(id);
      cancelAnimation(progress);
    };
  }, [active, delay, progress, reducedMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: active ? 0.55 * (1 - progress.value) : 0,
    transform: [{ scale: 0.72 + progress.value * (1.9 - 0.72) }],
  }));

  return <Animated.View pointerEvents="none" style={[styles.ring, { borderColor: color }, style]} />;
};

export const ArtworkDisc = ({ artwork, isPlaying, isMember, size }: ArtworkDiscProps) => {
  const reducedMotion = useReducedMotion();
  const spin = useSharedValue(0);
  const pulse = useSharedValue(0);

  const ringColor = isMember ? "rgba(223,181,12,0.6)" : "rgba(140,120,230,0.55)";
  const glowColor = isMember ? "rgba(223,181,12,0.5)" : "rgba(140,120,230,0.5)";
  const artBorder = isMember ? GOLD : "#FAF9FB";

  useEffect(() => {
    if (!isPlaying || reducedMotion) {
      cancelAnimation(spin);
      cancelAnimation(pulse);
      return;
    }

    spin.value = withRepeat(withTiming(360, { duration: GLOW_MS, easing: Easing.linear }), -1, false);
    pulse.value = withRepeat(withTiming(1, { duration: PULSE_MS / 2, easing: Easing.inOut(Easing.ease) }), -1, true);

    return () => {
      cancelAnimation(spin);
      cancelAnimation(pulse);
    };
  }, [isPlaying, reducedMotion, spin, pulse]);

  const glowStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const artStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + pulse.value * 0.035 }] }));

  const glowSize = size * 1.12;
  /* Stroked from the circle's centre line, so the radius leaves room for half
     the stroke on each side and the arc stays inside its box. */
  const stroke = Math.max(6, size * 0.06);
  const radius = (glowSize - stroke) / 2;

  return (
    <View style={[styles.container, { width: size, height: size }]} pointerEvents="none">
      <SonarRing delay={0} color={ringColor} active={isPlaying} />
      <SonarRing delay={SONAR_STAGGER_MS} color={ringColor} active={isPlaying} />
      <SonarRing delay={SONAR_STAGGER_MS * 2} color={ringColor} active={isPlaying} />

      <Animated.View style={[styles.glow, { width: glowSize, height: glowSize }, glowStyle]}>
        <Svg width={glowSize} height={glowSize}>
          <Defs>
            <LinearGradient id="discGlow" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={glowColor} stopOpacity="0" />
              <Stop offset="0.6" stopColor={glowColor} stopOpacity="1" />
              <Stop offset="1" stopColor={glowColor} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Circle
            cx={glowSize / 2}
            cy={glowSize / 2}
            r={radius}
            stroke="url(#discGlow)"
            strokeWidth={stroke}
            strokeLinecap="round"
            fill="none"
            /* Roughly the 120deg sweep the site's conic gradient shows. */
            strokeDasharray={`${2 * Math.PI * radius * 0.33} ${2 * Math.PI * radius}`}
          />
        </Svg>
      </Animated.View>

      <Animated.View
        style={[
          styles.art,
          { width: size, height: size, borderRadius: size / 2, borderColor: artBorder },
          isMember ? styles.artMemberShadow : styles.artShadow,
          artStyle,
        ]}
      >
        {!!artwork && <Image source={{ uri: artwork }} style={styles.artImg} />}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  ring: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 9999,
    borderWidth: 2,
  },
  glow: {
    position: "absolute",
  },
  art: {
    overflow: "hidden",
    borderWidth: 4,
    backgroundColor: "#1a1020",
  },
  artImg: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  artShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 20 },
    elevation: 12,
  },
  artMemberShadow: {
    shadowColor: GOLD,
    shadowOpacity: 0.4,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
});
