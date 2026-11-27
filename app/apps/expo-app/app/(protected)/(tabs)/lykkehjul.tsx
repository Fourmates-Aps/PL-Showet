import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Lykkehjul screen, which styles RN primitives directly.
import { ActivityIndicator, Image, Pressable, ScrollView, StyleProp, Text, useWindowDimensions, View, ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from "react-native-svg";
import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet } from "react-native-unistyles";
import { IconClockHour3, IconGift, IconLock, IconPlayerPlayFilled, IconTrophyFilled, IconUser, IconX } from "@tabler/icons-react-native";
import { useProfile } from "@/api/profile";
import { useIsMember } from "@/utils/useUserProfile";
import { useCurrentDraw, useDrawHistory, useUpcomingDraws, type HistoryEntry, type Prize } from "@/api/draws";
import { ClubBox } from "@/components/ClubBox";
import { getClub } from "@/utils/getClub";
import { type ClubName } from "@/types/club";
import { webAsset } from "@/utils/webAsset";

/**
 * Native twin of `lykkehjul.web.tsx` — the weekly draw: countdown, the mix →
 * draw → open → reveal animation, upcoming prizes and the hall of fame with
 * its replay overlay.
 *
 * The web file is already written in React Native primitives (Reanimated plus
 * react-native-svg), so the animation is the same code beat for beat. Only the
 * things a browser does for free had to be restated:
 *
 *   • CSS `radial-gradient` backgrounds — the pick flash and the reveal burst
 *     are drawn as SVG radial gradients from the same colour stops. The small
 *     tumbling balls keep the flat gold they fall back to on a narrow gamut.
 *   • `position: fixed` on the replay overlay — it is absolutely positioned
 *     inside the page's root view, which is full-screen, and rendered after
 *     the ScrollView so it paints above it on Android as well as iOS.
 *   • `backdrop-filter: blur` behind that overlay — native keeps the same
 *     rgba scrim without the blur.
 *   • `text-shadow` on TILLYKKE! — the RN text-shadow triplet, same colour,
 *     offset and radius.
 *   • Root-relative image paths (the crest, admin-uploaded prize art) resolve
 *     through `webAsset`.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GOLD_LT = "#FBE08A";
const GOLD_DK = "#B8860B";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
// The winner card — black with a gold frame, matching the platform's dark theme.
const CARD = "#100A18";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";

const CONFETTI_COLORS = [GOLD, GREEN, "#F87171", "#2952A3", GOLD_LT, CLOUD];

// Sample data for the `?demo=1` preview of the mix → draw → open → reveal animation.
const DEMO_PRIZE: Prize = {
  id: "demo",
  title: "Weekly iPhone 17 Pro",
  description: "Sådan ser en trækning ud!",
  image: null,
  draw_time: new Date().toISOString(),
  status: "drawing",
};
const DEMO_WINNER = "Jonas Berg";
const DEMO_CLUB = "LIV";
const DEMO_SPIN_MS = 6600;

// Draw beat timings (ms).
const T_LIFT = 1300;
const T_OPEN = 3000;

/** A CSS `radial-gradient(circle, …)` as an SVG fill — the one piece of the
 *  draw animation a browser gives away and native has to draw itself. */
const RadialGlow = ({ id, stops }: { id: string; stops: { offset: string; color: string; opacity: number }[] }) => (
  <Svg width="100%" height="100%">
    <Defs>
      <RadialGradient id={id} cx="50%" cy="50%" r="50%">
        {stops.map((st) => (
          <Stop key={st.offset} offset={st.offset} stopColor={st.color} stopOpacity={st.opacity} />
        ))}
      </RadialGradient>
    </Defs>
    <Circle cx="50%" cy="50%" r="50%" fill={`url(#${id})`} />
  </Svg>
);

/* radial-gradient(circle, GOLD_LT 0%, rgba(242,201,76,0.55) 32%, rgba(242,201,76,0) 70%) */
const PICK_FLASH_STOPS = [
  { offset: "0%", color: GOLD_LT, opacity: 1 },
  { offset: "32%", color: GOLD, opacity: 0.55 },
  { offset: "70%", color: GOLD, opacity: 0 },
];

/* radial-gradient(circle, GOLD_LT 0%, rgba(242,201,76,0.35) 34%, rgba(242,201,76,0) 68%) */
const REVEAL_BURST_STOPS = [
  { offset: "0%", color: GOLD_LT, opacity: 1 },
  { offset: "34%", color: GOLD, opacity: 0.35 },
  { offset: "68%", color: GOLD, opacity: 0 },
];

// ── Helpers ───────────────────────────────────────────────
/** "Jonas Berg" → "Jonas B." — a little privacy on the public reveal. */
const maskName = (name: string | null): string => {
  if (!name || !name.trim()) return "En heldig vinder";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
};

const drawTimeLabel = (iso: string) =>
  new Date(iso).toLocaleString("da-DK", {
    timeZone: "Europe/Copenhagen",
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const historyDate = (iso: string) =>
  new Date(iso).toLocaleDateString("da-DK", { timeZone: "Europe/Copenhagen", day: "numeric", month: "short", year: "numeric" });

const pad = (n: number) => String(n).padStart(2, "0");

// ── Fade-in wrapper (soft cross-fade between phases) ──────
const FadeIn = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => {
  const reduced = useReducedMotion();
  const o = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) o.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.quad) });
  }, [o, reduced]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
};

// ── Countdown (seconds cell pulses each tick) ─────────────
const Countdown = ({ target }: { target: number }) => {
  const reduced = useReducedMotion();
  const [now, setNow] = useState(Date.now());
  const pulse = useSharedValue(1);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ms = Math.max(0, target - now);
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  useEffect(() => {
    if (reduced) return;
    pulse.value = withSequence(withTiming(1.09, { duration: 110 }), withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) }));
  }, [s, pulse, reduced]);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  const cells: [number, string, boolean][] =
    d > 0
      ? [
          [d, "DAGE", false],
          [h, "TIMER", false],
          [m, "MIN", false],
          [s, "SEK", true],
        ]
      : [
          [h, "TIMER", false],
          [m, "MIN", false],
          [s, "SEK", true],
        ];
  return (
    <View style={styles.countRow}>
      {cells.map(([v, label, isSec], i) => (
        <Animated.View key={i} style={[styles.countCell, isSec && pulseStyle]}>
          <Text style={styles.countNum}>{pad(v)}</Text>
          <Text style={styles.countLabel}>{label}</Text>
        </Animated.View>
      ))}
    </View>
  );
};

// ── Ball / bowl pieces ────────────────────────────────────
const ballDefs = (id: string) => (
  <Defs>
    <RadialGradient id={id} cx="0.38" cy="0.28" r="0.9">
      <Stop offset="0" stopColor={GOLD_LT} />
      <Stop offset="0.55" stopColor={GOLD} />
      <Stop offset="1" stopColor={GOLD_DK} />
    </RadialGradient>
  </Defs>
);

/** A dome (top) or cup (bottom) half of a ball, `w` = 2·`r`. */
const Hemisphere = ({ w, r, kind }: { w: number; r: number; kind: "dome" | "cup" }) => (
  <Svg width={w} height={r}>
    {ballDefs(`hemi-${kind}`)}
    <Path
      d={kind === "dome" ? `M0 ${r} A ${r} ${r} 0 0 1 ${w} ${r} Z` : `M0 0 A ${r} ${r} 0 0 0 ${w} 0 Z`}
      fill={`url(#hemi-${kind})`}
      stroke="rgba(0,0,0,0.25)"
      strokeWidth={1}
    />
    {kind === "dome" && (
      <Path
        d={`M${r * 0.45} ${r * 0.72} A ${r * 0.6} ${r * 0.6} 0 0 1 ${r * 1.05} ${r * 0.32}`}
        stroke="rgba(255,255,255,0.55)"
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    )}
  </Svg>
);

/** Glass bowl holding the remaining balls; rocks while mixing. During the mix
 *  beat the settled pile is hidden and the jittering MixingBalls take over on
 *  top, so the balls read as tumbling rather than sitting still. */
const Bowl = ({ size, rock, showBalls = true }: { size: number; rock: SharedValue<number>; showBalls?: boolean }) => {
  const S = size;
  const bw = S * 0.64;
  const bh = S * 0.34;
  const cx = S / 2;
  const br = S * 0.044;
  const balls = useMemo(() => {
    const rows = [
      { y: 0.48, n: 4 },
      { y: 0.68, n: 5 },
      { y: 0.86, n: 3 },
    ];
    const out: { x: number; y: number }[] = [];
    for (const row of rows) {
      const span = bw * 0.72 * (row.n / 5);
      for (let i = 0; i < row.n; i++) {
        const x = cx - span / 2 + (row.n === 1 ? span / 2 : (span / (row.n - 1)) * i);
        out.push({ x, y: 6 + row.y * bh });
      }
    }
    return out;
  }, [S, bw, bh, cx]);

  const rockStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rock.value * 2.6}deg` }] }));

  return (
    <Animated.View style={rockStyle}>
      <Svg width={S} height={bh + 12}>
        {ballDefs("bowlball")}
        <Path
          d={`M ${cx - bw / 2} 6 A ${bw / 2} ${bh} 0 0 0 ${cx + bw / 2} 6`}
          fill="rgba(255,255,255,0.05)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth={2}
        />
        {showBalls &&
          balls.map((b, i) => <Circle key={i} cx={b.x} cy={b.y} r={br} fill="url(#bowlball)" stroke="rgba(0,0,0,0.28)" strokeWidth={0.75} />)}
        <Ellipse cx={cx} cy={6} rx={bw / 2} ry={S * 0.028} fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth={2} />
      </Svg>
    </Animated.View>
  );
};

/** One gold ball that tumbles inside the bowl while `mix` is high, then settles
 *  (and fades) to 0 as the draw begins. Each ball has its own phase + speed so
 *  the cluster jostles chaotically rather than in lockstep. */
const MixBall = ({ base, r, mix, seed }: { base: { x: number; y: number }; r: number; mix: SharedValue<number>; seed: number }) => {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 520 + (seed % 5) * 80, easing: Easing.linear }), -1, false);
  }, [t]);
  const st = useAnimatedStyle(() => {
    const a = mix.value;
    const ph = seed * 1.7;
    const jx = Math.sin(t.value * 6.283 + ph) * r * 1.5 * a;
    // Bias the vertical jitter upward so balls look like they bounce off the base.
    const bounce = Math.abs(Math.sin(t.value * 6.283 * 1.3 + ph));
    const jy = (Math.cos(t.value * 6.283 * 1.35 + ph) * r * 0.9 - bounce * r * 1.6) * a;
    return { opacity: a, transform: [{ translateX: jx }, { translateY: jy }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: base.x - r,
          top: base.y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: r,
          backgroundColor: GOLD,
          borderWidth: 1,
          borderColor: "rgba(0,0,0,0.25)",
        },
        styles.mixBallBg,
        st,
      ]}
    />
  );
};

/** The tumbling cluster overlaid on the bowl during the mix beat. */
const MixingBalls = ({ size, mix }: { size: number; mix: SharedValue<number> }) => {
  const reduced = useReducedMotion();
  const S = size;
  const r = S * 0.05;
  const balls = useMemo(() => {
    const rows = [
      { y: 0.2, n: 4 },
      { y: 0.5, n: 5 },
      { y: 0.78, n: 3 },
    ];
    const cx = S / 2;
    const spanW = S * 0.5;
    const top = S * 0.66;
    const band = S * 0.24;
    const out: { x: number; y: number }[] = [];
    for (const row of rows) {
      const span = spanW * (row.n / 5);
      for (let i = 0; i < row.n; i++) {
        const x = cx - span / 2 + (row.n === 1 ? span / 2 : (span / (row.n - 1)) * i);
        out.push({ x, y: top + row.y * band });
      }
    }
    return out;
  }, [S]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: S, height: S }}>
      {balls.map((b, i) => (
        <MixBall key={i} base={b} r={r} mix={mix} seed={i} />
      ))}
    </View>
  );
};

/** Fan of gold light behind the opening capsule. */
const Rays = ({ size, progress }: { size: number; progress: SharedValue<number> }) => {
  const reduced = useReducedMotion();
  const spin = useSharedValue(0);
  useEffect(() => {
    if (!reduced) spin.value = withRepeat(withTiming(360, { duration: 11000, easing: Easing.linear }), -1, false);
  }, [spin, reduced]);
  const st = useAnimatedStyle(() => ({
    opacity: progress.value * 0.55,
    transform: [{ rotate: `${spin.value}deg` }, { scale: 0.5 + progress.value * 0.7 }],
  }));
  const c = size / 2;
  const R = size * 0.46;
  const wq = R * 0.05;
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", width: size, height: size, left: 0, top: 0 }, st]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="ray" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0.15" stopColor={GOLD_LT} stopOpacity="0.9" />
            <Stop offset="1" stopColor={GOLD} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {rays.map((a) => (
          <G key={a} rotation={a} origin={`${c}, ${c}`}>
            <Path d={`M ${c} ${c} L ${c - wq} ${c - R} L ${c + wq} ${c - R} Z`} fill="url(#ray)" />
          </G>
        ))}
      </Svg>
    </Animated.View>
  );
};

/** One-shot diagonal sheen sweeping across a card. */
const Shimmer = ({ w, h, radius, delay = 300 }: { w: number; h: number; radius: number; delay?: number }) => {
  const reduced = useReducedMotion();
  const x = useSharedValue(-1);
  useEffect(() => {
    if (!reduced) x.value = withDelay(delay, withTiming(1, { duration: 950, easing: Easing.inOut(Easing.quad) }));
  }, [x, delay, reduced]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * w * 1.3 }, { rotate: "18deg" }] }));
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", width: w, height: h, borderRadius: radius, overflow: "hidden" }}>
      <Animated.View
        style={[{ position: "absolute", top: -h * 0.5, width: w * 0.32, height: h * 2, backgroundColor: "rgba(255,255,255,0.4)" }, st]}
      />
    </View>
  );
};

/** A ring of gold dust that rises + twinkles around the reveal. */
const Sparkle = ({ index, size }: { index: number; size: number }) => {
  const reduced = useReducedMotion();
  const p = useSharedValue(0);
  const { x0, drift, s, delay } = useMemo(() => {
    const a = (index / 7) * Math.PI * 2;
    return { x0: size / 2 + Math.cos(a) * size * 0.32, drift: Math.sin(a) * 18, s: 3 + (index % 3), delay: 120 + index * 90 };
  }, [index, size]);
  useEffect(() => {
    if (!reduced) p.value = withDelay(delay, withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false));
  }, [p, delay, reduced]);
  const st = useAnimatedStyle(() => ({
    opacity: Math.sin(p.value * Math.PI),
    transform: [{ translateX: p.value * drift }, { translateY: -p.value * size * 0.3 }],
  }));
  if (reduced) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: x0, top: size * 0.55, width: s, height: s, borderRadius: s, backgroundColor: GOLD_LT }, st]}
    />
  );
};

// ── State 2: the draw (bowl mixes → ball lifts → capsule hinges open) ─
const BallDrawing = ({ size }: { size: number }) => {
  const reduced = useReducedMotion();
  const S = size;
  const rBall = S * 0.135;
  const ballD = rBall * 2;
  const cardW = rBall * 2.4;
  const cardH = rBall * 3.2;

  const rock = useSharedValue(0);
  const lift = useSharedValue(0);
  const open = useSharedValue(0);
  const glow = useSharedValue(0.15);
  const wob = useSharedValue(0);
  const mix = useSharedValue(reduced ? 0 : 1);
  const flash = useSharedValue(0);
  const [stage, setStage] = useState<"mix" | "lift" | "open">(reduced ? "open" : "mix");

  useEffect(() => {
    if (reduced) {
      lift.value = 1;
      open.value = 1;
      glow.value = 0.6;
      mix.value = 0;
      return;
    }
    // Mix: bowl rocks harder while the balls tumble inside it.
    rock.value = withSequence(
      withRepeat(withTiming(1, { duration: 100, easing: Easing.inOut(Easing.quad) }), 11, true),
      withTiming(0, { duration: 160 }),
    );
    // The tumbling balls settle out just before one is drawn.
    mix.value = withDelay(T_LIFT - 160, withTiming(0, { duration: 460, easing: Easing.out(Easing.quad) }));
    // A bright flash marks the instant a ball is picked.
    flash.value = withDelay(
      T_LIFT,
      withSequence(
        withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 560, easing: Easing.out(Easing.quad) }),
      ),
    );
    // Lift: ball rises with a settle-wobble.
    lift.value = withDelay(T_LIFT, withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) }));
    wob.value = withDelay(
      T_LIFT + 300,
      withSequence(withTiming(1, { duration: 180 }), withTiming(-0.7, { duration: 240 }), withTiming(0, { duration: 320 })),
    );
    // Open: capsule hinges + card + glow.
    open.value = withDelay(T_OPEN, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) }));
    glow.value = withDelay(T_OPEN, withRepeat(withTiming(0.9, { duration: 1000, easing: Easing.inOut(Easing.quad) }), -1, true));
    const t1 = setTimeout(() => setStage("lift"), T_LIFT);
    const t2 = setTimeout(() => setStage("open"), T_OPEN);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [reduced, rock, lift, open, glow, wob, mix, flash]);

  const assemblyStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - lift.value) * S * 0.32 }, { rotate: `${wob.value * 7}deg` }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value, transform: [{ scale: 0.6 + flash.value * 0.8 }] }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
    transform: [{ translateY: (1 - lift.value) * S * 0.32 }, { scale: 0.9 + glow.value * 0.25 }],
  }));
  const raysProgress = open;
  const topStyle = useAnimatedStyle(() => ({
    opacity: 1 - open.value * 0.05,
    transform: [{ rotate: `${-open.value * 128}deg` }, { translateY: -open.value * rBall * 0.35 }],
  }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, open.value * 1.7),
    transform: [{ translateY: -open.value * S * 0.18 }, { scale: 0.7 + open.value * 0.3 }],
  }));

  return (
    <>
      <View style={{ width: S, height: S }}>
        {/* Light fan behind the capsule */}
        <Rays size={S} progress={raysProgress} />
        {/* Glow behind the ball */}
        <Animated.View
          style={[
            {
              position: "absolute",
              left: S / 2 - rBall * 1.5,
              top: S * 0.28 - rBall * 1.5,
              width: rBall * 3,
              height: rBall * 3,
              borderRadius: 999,
              boxShadow: "0 0 60px 12px rgba(242,201,76,0.5)",
            },
            glowStyle,
          ]}
        />
        {/* Bowl + remaining balls (the settled pile hides while the mix tumbles) */}
        <View style={{ position: "absolute", left: 0, bottom: 0, width: S, alignItems: "center" }}>
          <Bowl size={S} rock={rock} showBalls={stage !== "mix"} />
        </View>
        {/* Balls tumbling through the mix */}
        <MixingBalls size={S} mix={mix} />
        {/* Pick flash — the moment one ball is drawn */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: S / 2 - S * 0.28,
              top: S * 0.28 - S * 0.28,
              width: S * 0.56,
              height: S * 0.56,
            },
            flashStyle,
          ]}
        >
          <RadialGlow id="pickFlash" stops={PICK_FLASH_STOPS} />
        </Animated.View>
        {/* The drawn ball */}
        <Animated.View
          style={[
            { position: "absolute", left: S / 2 - rBall, top: S * 0.28 - rBall, width: ballD, height: ballD, alignItems: "center" },
            assemblyStyle,
          ]}
        >
          {/* bottom half */}
          <View style={{ position: "absolute", bottom: 0, width: ballD, height: rBall }}>
            <Hemisphere w={ballD} r={rBall} kind="cup" />
          </View>
          {/* revealed card (glowing, no name yet) */}
          <Animated.View
            style={[
              {
                position: "absolute",
                top: rBall - cardH * 0.5,
                left: (ballD - cardW) / 2,
                width: cardW,
                height: cardH,
                borderRadius: 10,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: CARD,
                borderWidth: 1.5,
                borderColor: GOLD,
                boxShadow: "0 0 30px rgba(242,201,76,0.75)",
              },
              cardStyle,
            ]}
          >
            <Image source={{ uri: webAsset("/images/pllogo.png") }} style={{ width: cardW * 0.5, height: cardW * 0.5 }} resizeMode="contain" />
            <Shimmer w={cardW} h={cardH} radius={10} delay={900} />
          </Animated.View>
          {/* top half (hinges up on a back hinge) */}
          <Animated.View style={[{ position: "absolute", top: 0, width: ballD, height: rBall }, styles.capsuleHinge, topStyle]}>
            <Hemisphere w={ballD} r={rBall} kind="dome" />
          </Animated.View>
        </Animated.View>
        {stage === "open" && Array.from({ length: 7 }).map((_, i) => <Sparkle key={i} index={i} size={S} />)}
      </View>

      <Text style={styles.stepTitle}>{stage === "mix" ? "KUGLERNE BLANDES" : stage === "lift" ? "KUGLEN TRÆKKES" : "BOLDEN ÅBNES"}</Text>
      <View style={styles.stepRow}>
        <ActivityIndicator size="small" color={GOLD} />
        <Text style={styles.stepText}>{stage === "mix" ? "Blander deltagere…" : stage === "lift" ? "Trækker bold…" : "Åbner bolden…"}</Text>
      </View>
    </>
  );
};

/**
 * The mark on the winner card: the winner's favourite club shown in its brand
 * colours (gradient + three-letter code), exactly like the favourite-team picker
 * in settings/select-club — never the crest artwork. Falls back to the PL logo
 * only when the winner supports no club. */
const WinnerClubMark = ({ club, size }: { club?: string | null; size: number }) => {
  if (club) return <ClubBox code={club as ClubName} size={size} />;
  return <Image source={{ uri: webAsset("/images/pllogo.png") }} style={{ width: size, height: size }} resizeMode="contain" />;
};

// ── State 3: winner card stands up in the bowl ────────────
const WinnerReveal = ({ size, winner, club }: { size: number; winner: string; club?: string | null }) => {
  const reduced = useReducedMotion();
  const S = size;
  const cardW = S * 0.58;
  const cardH = S * 0.78;
  const clubName = club ? getClub(club).name : null;
  const reveal = useSharedValue(reduced ? 1 : 0);
  const ring = useSharedValue(0);
  const float = useSharedValue(0);
  const box = useSharedValue(reduced ? 1 : 0);
  const name = useSharedValue(reduced ? 1 : 0);
  const cheer = useSharedValue(reduced ? 1 : 0);
  const burst = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    // A gold flash bursts the instant the card stands up.
    burst.value = withSequence(
      withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 640, easing: Easing.out(Easing.quad) }),
    );
    reveal.value = withTiming(1, { duration: 780, easing: Easing.out(Easing.back(1.5)) });
    ring.value = withDelay(120, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
    // Sequence: the club box pops in FIRST, then the winner's name springs in.
    box.value = withDelay(360, withTiming(1, { duration: 460, easing: Easing.out(Easing.back(2.4)) }));
    name.value = withDelay(880, withTiming(1, { duration: 460, easing: Easing.out(Easing.back(2)) }));
    // "TILLYKKE!" springs in over the top of the celebration.
    cheer.value = withDelay(340, withTiming(1, { duration: 540, easing: Easing.out(Easing.back(2.2)) }));
    float.value = withDelay(1100, withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [reveal, ring, box, name, float, cheer, burst, reduced]);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, reveal.value * 1.6),
    transform: [{ translateY: (1 - reveal.value) * S * 0.22 - float.value * 5 }, { scale: 0.82 + reveal.value * 0.18 }],
  }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: (1 - ring.value) * 0.7, transform: [{ scale: 0.3 + ring.value * 1.5 }] }));
  const boxStyle = useAnimatedStyle(() => ({ opacity: box.value, transform: [{ scale: 0.5 + box.value * 0.5 }] }));
  const nameStyle = useAnimatedStyle(() => ({
    opacity: name.value,
    transform: [{ translateY: (1 - name.value) * 10 }, { scale: 0.85 + name.value * 0.15 }],
  }));
  const cheerStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, cheer.value * 1.4),
    transform: [{ scale: 0.55 + cheer.value * 0.45 }, { translateY: (1 - cheer.value) * 12 }],
  }));
  const burstStyle = useAnimatedStyle(() => ({ opacity: burst.value * 0.85, transform: [{ scale: 0.4 + burst.value * 0.9 }] }));

  return (
    <>
      <View style={{ width: S, height: S }}>
        {/* Gold burst behind everything at the reveal instant */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: S * 0.06,
              top: S * 0.1,
              width: S * 0.88,
              height: S * 0.88,
            },
            burstStyle,
          ]}
        >
          <RadialGlow id="revealBurst" stops={REVEAL_BURST_STOPS} />
        </Animated.View>
        <ConfettiBurst />
        {/* shockwave ring */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              left: S / 2 - S * 0.22,
              top: S * 0.3,
              width: S * 0.44,
              height: S * 0.44,
              borderRadius: 999,
              borderWidth: 2,
              borderColor: GOLD,
            },
            ringStyle,
          ]}
        />
        {/* TILLYKKE! banner springs in above the card */}
        <Animated.View
          pointerEvents="none"
          style={[{ position: "absolute", top: S * 0.015, left: 0, width: S, alignItems: "center" }, cheerStyle]}
        >
          <Text style={styles.tillykke}>TILLYKKE!</Text>
        </Animated.View>
        {/* bowl half */}
        <View style={{ position: "absolute", bottom: S * 0.06, width: S, alignItems: "center" }}>
          <Hemisphere w={S * 0.52} r={S * 0.26} kind="cup" />
        </View>
        {/* standing winner card — a larger card, content as one balanced stack.
            The club box pops in first, then the winner's name springs in. */}
        <Animated.View
          style={[
            {
              position: "absolute",
              left: S / 2 - cardW / 2,
              bottom: S * 0.12,
              width: cardW,
              height: cardH,
              borderRadius: 18,
              backgroundColor: CARD,
              borderWidth: 2,
              borderColor: GOLD,
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: cardW * 0.1,
              paddingVertical: cardH * 0.09,
              gap: 12,
              boxShadow: "0 16px 50px rgba(0,0,0,0.55), 0 0 40px rgba(242,201,76,0.55)",
            },
            cardStyle,
          ]}
        >
          {/* Team box first — brand colours + code, like settings/select-club */}
          <Animated.View style={[boxStyle, { alignItems: "center", gap: 7 }]}>
            <WinnerClubMark club={club} size={cardW * 0.4} />
            {!!clubName && (
              <Text style={styles.winClubName} numberOfLines={1}>
                {clubName}
              </Text>
            )}
          </Animated.View>
          {/* Winner name second */}
          <Animated.View style={[nameStyle, { maxWidth: "100%", alignItems: "center" }]}>
            <Text style={styles.winName} numberOfLines={1}>
              {maskName(winner)}
            </Text>
            <Text style={styles.winSub}>MEDLEM AF PL KLUBBEN</Text>
          </Animated.View>
          <Shimmer w={cardW} h={cardH} radius={18} delay={700} />
        </Animated.View>
        {Array.from({ length: 7 }).map((_, i) => (
          <Sparkle key={i} index={i} size={S} />
        ))}
      </View>
      <Text style={styles.stepTitle}>VINDEREN ER…</Text>
    </>
  );
};

// ── Confetti ──────────────────────────────────────────────
const ConfettiPiece = ({ index }: { index: number }) => {
  const p = useSharedValue(0);
  const { dx, dy, rotEnd, size, color, delay } = useMemo(() => {
    const angle = (-90 + (Math.random() * 150 - 75)) * (Math.PI / 180);
    const dist = 90 + Math.random() * 150;
    return {
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      rotEnd: Math.random() * 720 - 360,
      size: 7 + Math.random() * 6,
      color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      delay: Math.random() * 160,
    };
  }, [index]);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }));
  }, [delay, p]);
  const st = useAnimatedStyle(() => ({
    opacity: p.value < 0.8 ? 1 : Math.max(0, 1 - (p.value - 0.8) / 0.2),
    transform: [{ translateX: p.value * dx }, { translateY: p.value * dy + p.value * p.value * 200 }, { rotate: `${p.value * rotEnd}deg` }],
  }));
  return <Animated.View style={[{ position: "absolute", width: size, height: size * 0.6, borderRadius: 2, backgroundColor: color }, st]} />;
};
const ConfettiBurst = () => {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={styles.confetti}>
      {Array.from({ length: 32 }).map((_, i) => (
        <ConfettiPiece key={i} index={i} />
      ))}
    </View>
  );
};

// ── Hall of Fame ──────────────────────────────────────────
// A gold lock badge pinned to a prize card, shown to non-members so it reads as
// members-only at a glance.
const LockBadge = () => (
  <View style={styles.lockBadge}>
    <IconLock size={16} color={DARK} strokeWidth={2.5} />
  </View>
);

// ── Upcoming draws — each rendered as the same big prize card as the featured
//    draw (image → title → description → date chip → countdown), stacked. ──
const UpcomingDrawCard = ({ prize }: { prize: Prize }) => {
  const isMember = useIsMember();
  return (
    <View style={styles.drawCard}>
      {!isMember && <LockBadge />}
      {prize.image ? (
        <Image source={{ uri: webAsset(prize.image) }} style={styles.prizeImage} resizeMode="cover" />
      ) : (
        <View style={styles.upcomingImageFallback}>
          <IconGift size={40} color={GOLD} />
        </View>
      )}
      <View style={styles.prizeBody}>
        <Text style={styles.prizeEyebrow}>KOMMENDE PRÆMIE</Text>
        <Text style={styles.prizeTitle}>{prize.title}</Text>
        {!!prize.description && <Text style={styles.prizeDesc}>{prize.description}</Text>}
        <View style={styles.stateBlock}>
          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <IconClockHour3 size={15} color={GOLD} />
              <Text style={styles.metaText}>{drawTimeLabel(prize.draw_time)}</Text>
            </View>
          </View>
          <Countdown target={new Date(prize.draw_time).getTime()} />
          {isMember ? (
            <View style={styles.enteredPill}>
              <Text style={styles.enteredText}>✓ Du er automatisk med i trækningen</Text>
            </View>
          ) : (
            <MemberCta />
          )}
        </View>
      </View>
    </View>
  );
};

const UpcomingDraws = ({ prizes }: { prizes: Prize[] }) => {
  if (prizes.length === 0) return null;
  return (
    <View style={styles.upcomingSection}>
      <Text style={styles.hofTitle}>KOMMENDE LODTRÆKNINGER</Text>
      <View style={styles.upcomingList}>
        {prizes.map((p) => (
          <UpcomingDrawCard key={p.id} prize={p} />
        ))}
      </View>
    </View>
  );
};

// Full-screen overlay that re-plays a past draw: the bowl mix → ball draw → the
// winner reveal, ending on the winner's card (their club crest fetched live).
// The winner is clickable through to their public profile.
const ReplayOverlay = ({ entry, onClose }: { entry: HistoryEntry; onClose: () => void }) => {
  const { width, height } = useWindowDimensions();
  // Floor at 200 so a short viewport can't drive the stage negative (which crashes the SVGs).
  const size = Math.max(200, Math.min(320, width - 48, height - 260));
  const [phase, setPhase] = useState<"drawing" | "result">("drawing");
  const [run, setRun] = useState(0);
  // The winner's favourite club drives the crest on the reveal card.
  const { data: winnerProfile } = useProfile(entry.winner_user_id);

  useEffect(() => {
    setPhase("drawing");
    const id = setTimeout(() => setPhase("result"), DEMO_SPIN_MS);
    return () => clearTimeout(id);
  }, [run]);

  const openProfile = () => {
    if (entry.winner_user_id) {
      onClose();
      router.push({ pathname: "/profile/[id]", params: { id: entry.winner_user_id } });
    }
  };

  return (
    <View style={styles.overlay}>
      <Pressable style={styles.overlayBackdrop} onPress={onClose} accessibilityLabel="Luk" />
      <View style={styles.overlayCard}>
        <Pressable style={styles.overlayClose} onPress={onClose} accessibilityRole="button" accessibilityLabel="Luk">
          <IconX size={18} color={CLOUD} />
        </Pressable>

        <Text style={styles.prizeEyebrow}>GENAFSPIL · {historyDate(entry.executed_at).toUpperCase()}</Text>
        <Text style={styles.overlayTitle} numberOfLines={2}>
          {entry.title}
        </Text>

        <View style={styles.overlayStage}>
          {phase === "drawing" ? (
            <FadeIn style={styles.stateBlock}>
              <BallDrawing key={`replay-draw-${run}`} size={size} />
            </FadeIn>
          ) : (
            <FadeIn style={styles.stateBlock}>
              <WinnerReveal key={`replay-win-${run}`} size={size} winner={entry.winner_name ?? ""} club={winnerProfile?.fan_of ?? null} />
            </FadeIn>
          )}
        </View>

        {phase === "result" && (
          <View style={styles.overlayActions}>
            {!!entry.winner_user_id && (
              <Pressable style={styles.overlayProfileBtn} onPress={openProfile} accessibilityRole="button">
                <IconUser size={15} color={DARK} strokeWidth={2.5} />
                <Text style={styles.overlayProfileText}>Se {maskName(entry.winner_name)}s profil</Text>
              </Pressable>
            )}
            <Pressable style={styles.replayBtn} onPress={() => setRun((n) => n + 1)} accessibilityRole="button">
              <IconPlayerPlayFilled size={15} color={DARK} />
              <Text style={styles.replayText}>Afspil igen</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
};

// One past-winner row. Tapping it re-plays that draw's winning animation, with a
// press-scale micro-interaction so it reads as interactive.
const HofRow = ({ entry, onReplay }: { entry: HistoryEntry; onReplay: (e: HistoryEntry) => void }) => {
  const reduced = useReducedMotion();
  const press = useSharedValue(0);
  const clickable = !!entry.winner_user_id;

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: reduced ? 1 : 1 - press.value * 0.02 }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        style={[styles.hofRow, clickable && styles.hofRowClickable]}
        onPress={() => clickable && onReplay(entry)}
        disabled={!clickable}
        onPressIn={() => (press.value = withTiming(1, { duration: 90 }))}
        onPressOut={() => (press.value = withTiming(0, { duration: 140 }))}
        accessibilityRole="button"
        accessibilityLabel={entry.winner_name ? `Genafspil trækningen — ${maskName(entry.winner_name)} vandt` : "Vinder"}
      >
        <View style={styles.hofMedal}>
          <IconTrophyFilled size={16} color={GOLD} />
        </View>
        <View style={styles.hofText}>
          <Text style={styles.hofName}>{maskName(entry.winner_name)}</Text>
          <Text style={styles.hofPrize} numberOfLines={1}>
            {entry.title}
          </Text>
        </View>
        <Text style={styles.hofDate}>{historyDate(entry.executed_at)}</Text>
        {clickable && (
          <View style={styles.hofReplayHint}>
            <IconPlayerPlayFilled size={13} color={GOLD} />
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

const HallOfFame = ({ entries, onReplay }: { entries: HistoryEntry[]; onReplay: (e: HistoryEntry) => void }) => {
  if (entries.length === 0) return null;
  return (
    <View style={styles.hof}>
      <Text style={styles.hofTitle}>TIDLIGERE VINDERE</Text>
      <View style={styles.hofList}>
        {entries.map((e, i) => (
          <HofRow key={`${e.prize_id}-${i}`} entry={e} onReplay={onReplay} />
        ))}
      </View>
    </View>
  );
};

// Free users get this in place of the member "auto-entered" pill — they can see
// every draw, but the way in is to join.
/* IAP disabled: renders nothing. A free user simply does not get the member
   "auto-entered" pill, rather than being prompted to become one. */
const MemberCta = () => null;

// const MemberCta = () => (
//   <Pressable style={styles.cta} onPress={() => router.push("/member")} accessibilityRole="button">
//     <IconLock size={15} color={DARK} strokeWidth={2.5} />
//     <Text style={styles.ctaText}>Bliv medlem &amp; vind</Text>
//   </Pressable>
// );

export default function LykkehjulPage() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 700;
  const drawSize = Math.min(isDesktop ? 340 : 300, width - 72);

  const isMember = useIsMember();

  const { data: current, isLoading } = useCurrentDraw();
  const { data: history = [] } = useDrawHistory();
  const { data: upcoming = [] } = useUpcomingDraws();

  const prize = current?.prize ?? null;
  const winner = current?.result?.winner_name ?? null;
  // The list shows every scheduled draw except the one already featured above.
  const upcomingList = useMemo(() => upcoming.filter((p) => p.id !== prize?.id), [upcoming, prize?.id]);

  const [tick, setTick] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const drawPassed = prize ? new Date(prize.draw_time).getTime() <= tick : false;
  const realPhase: "none" | "countdown" | "drawing" | "result" = useMemo(() => {
    if (!prize) return "none";
    if (prize.status === "completed" && winner) return "result";
    if (prize.status === "drawing" || (prize.status === "scheduled" && drawPassed)) return "drawing";
    return "countdown";
  }, [prize, winner, drawPassed]);

  // Demo preview (?demo=1): play mix → draw → open → reveal without a real draw.
  const params = useLocalSearchParams<{ demo?: string }>();
  const demo = params.demo === "1" || params.demo === "true";
  const [demoRun, setDemoRun] = useState(0);
  const [demoPhase, setDemoPhase] = useState<"drawing" | "result">("drawing");
  // Replay overlay lives at the page root (a sibling of the ScrollView) so its
  // fixed positioning covers the viewport wherever the list is scrolled — nesting
  // it inside the Hall of Fame made it render far down the page.
  const [replay, setReplay] = useState<HistoryEntry | null>(null);

  const phase = demo ? demoPhase : realPhase;
  const effPrize = demo ? DEMO_PRIZE : prize;
  const effWinner = demo ? DEMO_WINNER : winner;

  useEffect(() => {
    if (!demo) return;
    setDemoPhase("drawing");
    const id = setTimeout(() => setDemoPhase("result"), DEMO_SPIN_MS);
    return () => clearTimeout(id);
  }, [demo, demoRun]);

  if (isLoading && !demo) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Text style={styles.breadcrumb}>PROFIL / UGENTLIG LODTRÆKNINGER</Text>
          <Text style={styles.h1}>Ugentlige lodtrækninger</Text>
          <View style={styles.loading}>
            <ActivityIndicator color={GOLD} />
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.page}>
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Text style={styles.breadcrumb}>PROFIL / UGENTLIG LODTRÆKNINGER</Text>
          <Text style={styles.h1}>Ugentlige lodtrækninger</Text>
          <Text style={styles.subtitle}>
            Her kan du se de ugentlige lodtrækninger, hvornår de trækkes, hvad der er på højkant & holde øje med om du vinder
          </Text>

          {!demo && phase === "none" ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>Der er ingen aktiv lodtrækning lige nu — hold øje, en ny er på vej!</Text>
            </View>
          ) : (
            <View style={styles.drawCard}>
              {!demo && !isMember && <LockBadge />}
              {!!effPrize?.image && <Image source={{ uri: webAsset(effPrize.image) }} style={styles.prizeImage} resizeMode="cover" />}
              <View style={styles.prizeBody}>
                <Text style={styles.prizeEyebrow}>UGENS PRÆMIE</Text>
                <Text style={styles.prizeTitle}>{effPrize?.title}</Text>
                {!!effPrize?.description && <Text style={styles.prizeDesc}>{effPrize.description}</Text>}

                {/* State 1 — countdown */}
                {phase === "countdown" && effPrize && (
                  <FadeIn style={styles.stateBlock}>
                    <View style={styles.metaRow}>
                      <View style={styles.metaChip}>
                        <IconClockHour3 size={15} color={GOLD} />
                        <Text style={styles.metaText}>{drawTimeLabel(effPrize.draw_time)}</Text>
                      </View>
                    </View>
                    <Countdown target={new Date(effPrize.draw_time).getTime()} />
                    {isMember ? (
                      <View style={styles.enteredPill}>
                        <Text style={styles.enteredText}>✓ Du er automatisk med i trækningen</Text>
                      </View>
                    ) : (
                      <MemberCta />
                    )}
                  </FadeIn>
                )}

                {/* State 2 — the draw */}
                {phase === "drawing" && (
                  <FadeIn style={styles.stateBlock}>
                    <BallDrawing key={`draw-${demoRun}`} size={drawSize} />
                  </FadeIn>
                )}

                {/* State 3 — winner */}
                {phase === "result" && (
                  <FadeIn style={styles.stateBlock}>
                    <WinnerReveal
                      key={`win-${demoRun}`}
                      size={drawSize}
                      winner={effWinner ?? ""}
                      club={demo ? DEMO_CLUB : (current?.result?.winner_fan_of ?? null)}
                    />
                    {!demo && !isMember && <MemberCta />}
                    {demo && (
                      <Pressable style={styles.replayBtn} onPress={() => setDemoRun((n) => n + 1)}>
                        <IconPlayerPlayFilled size={15} color={DARK} />
                        <Text style={styles.replayText}>Kør demo igen</Text>
                      </Pressable>
                    )}
                  </FadeIn>
                )}
              </View>
            </View>
          )}

          <UpcomingDraws prizes={upcomingList} />

          <HallOfFame entries={history} onReplay={setReplay} />
        </View>
      </ScrollView>
      {replay && <ReplayOverlay entry={replay} onClose={() => setReplay(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: { paddingHorizontal: 40, paddingTop: 32 },
  breadcrumb: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "Anton", fontSize: 32, color: CLOUD, marginBottom: 10 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 28, maxWidth: 560 },

  loading: { paddingVertical: 60, alignItems: "center" },
  emptyState: { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 28, alignItems: "center" },
  emptyText: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center" },

  drawCard: { backgroundColor: PANEL, borderRadius: 20, borderWidth: 1, borderColor: BORDER, overflow: "hidden" },
  prizeImage: { width: "100%", height: 190 },
  prizeBody: { padding: 26, alignItems: "center" },
  prizeEyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.6, color: GOLD, marginBottom: 8 },
  prizeTitle: { fontFamily: "Anton", fontSize: 26, color: CLOUD, textAlign: "center", marginBottom: 8 },
  prizeDesc: { fontFamily: "Inter", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 21, maxWidth: 460 },

  stateBlock: { alignItems: "center", gap: 14, marginTop: 22, width: "100%" },

  metaRow: { flexDirection: "row", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
  },
  metaText: { fontFamily: "InterSemiBold", fontSize: 12.5, color: CLOUD },

  countRow: { flexDirection: "row", gap: 12 },
  countCell: {
    backgroundColor: DARK,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.25)",
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    minWidth: 74,
  },
  countNum: { fontFamily: "Anton", fontSize: 30, color: GOLD },
  countLabel: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.2, color: GRAY, marginTop: 2 },

  enteredPill: {
    backgroundColor: "rgba(74,222,128,0.12)",
    borderWidth: 1,
    borderColor: "rgba(74,222,128,0.3)",
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 18,
  },
  enteredText: { fontFamily: "InterSemiBold", fontSize: 13, color: GREEN },

  tillykke: {
    fontFamily: "Anton",
    fontSize: 34,
    letterSpacing: 1.5,
    color: GOLD,
    textAlign: "center",
    textShadowColor: "rgba(242,201,76,0.65)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 22,
  },
  stepTitle: { fontFamily: "Anton", fontSize: 19, letterSpacing: 1, color: CLOUD, textAlign: "center" },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  stepText: { fontFamily: "InterSemiBold", fontSize: 13.5, color: GRAY },

  winClubName: { fontFamily: "Anton", fontSize: 15, color: CLOUD, letterSpacing: 0.4, textTransform: "uppercase", opacity: 0.65 },
  winName: { fontFamily: "Anton", fontSize: 30, color: CLOUD, textAlign: "center", letterSpacing: 0.5, paddingHorizontal: 8 },
  winSub: { fontFamily: "InterSemiBold", fontSize: 10.5, letterSpacing: 1.3, color: GOLD, marginTop: 4, textAlign: "center" },

  /* The web gives the tumbling balls a radial sheen. At this size (a tenth of
     the stage) a flat gold disc with the same dark rim reads identically in
     motion, and it costs no extra SVG surface per ball. */
  mixBallBg: { backgroundColor: GOLD },

  confetti: { position: "absolute", top: 6, left: "50%", width: 0, height: 0, zIndex: 30 },

  replayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  replayText: { fontFamily: "Anton", fontSize: 14, color: DARK, letterSpacing: 0.5 },

  cta: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 26,
  },
  lockBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    zIndex: 2,
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: GOLD,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 14px rgba(0,0,0,0.45)",
  },
  ctaText: { fontFamily: "Anton", fontSize: 15, letterSpacing: 0.5, color: DARK },

  hof: { marginTop: 34 },
  hofTitle: { fontFamily: "InterSemiBold", fontSize: 12, letterSpacing: 1.5, color: GOLD, marginBottom: 14 },
  hofList: { gap: 10 },
  hofRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  /* The web marks a replayable row with a pointer cursor; a phone has none, so
     the gold replay chip beside the row is the affordance. */
  hofRowClickable: {},
  hofReplayHint: {
    width: 30,
    height: 30,
    borderRadius: 999,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  // The capsule top hinges on its lower-left.
  capsuleHinge: { transformOrigin: "18% 100%" },

  // ── Replay overlay ────────────────────────────────
  /* Rendered as the last child of the page's root view, which fills the screen —
     the native stand-in for the web's `position: fixed`. */
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    zIndex: 100,
  },
  overlayBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(5,3,10,0.82)" },
  overlayCard: {
    width: "100%",
    maxWidth: 460,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 22,
    paddingVertical: 26,
    paddingHorizontal: 22,
    alignItems: "center",
    gap: 6,
    boxShadow: "0 24px 70px rgba(0,0,0,0.6)",
  },
  overlayClose: {
    position: "absolute",
    top: 14,
    right: 14,
    zIndex: 2,
    width: 34,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
  },
  overlayTitle: { fontFamily: "Anton", fontSize: 22, color: CLOUD, textAlign: "center", marginBottom: 4, maxWidth: 340 },
  overlayStage: { alignItems: "center", justifyContent: "center", minHeight: 300, width: "100%" },
  overlayActions: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "center", marginTop: 6 },
  overlayProfileBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  overlayProfileText: { fontFamily: "Anton", fontSize: 14, color: DARK, letterSpacing: 0.3 },
  hofMedal: { width: 34, height: 34, borderRadius: 9, backgroundColor: "rgba(242,201,76,0.12)", alignItems: "center", justifyContent: "center" },
  upcomingSection: { marginTop: 34 },
  upcomingList: { gap: 20 },
  upcomingImageFallback: {
    width: "100%",
    height: 190,
    backgroundColor: "rgba(242,201,76,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  hofText: { flex: 1, minWidth: 0 },
  hofName: { fontFamily: "Anton", fontSize: 15, color: CLOUD },
  hofPrize: { fontFamily: "Inter", fontSize: 12.5, color: GRAY },
  hofDate: { fontFamily: "Inter", fontSize: 11.5, color: GRAY },
});
