import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens (index.web.tsx) which use RN Text directly.
import { ActivityIndicator, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle, Defs, G, LinearGradient as SvgLinearGradient, Path, RadialGradient, Stop, Text as SvgText } from "react-native-svg";
import { router } from "expo-router";
import { StyleSheet } from "react-native-unistyles";
import { IconGiftFilled, IconLock, IconRotateClockwise2 } from "@tabler/icons-react-native";
import { useUserProfile } from "@/api/profile";
import { useSpinWheel, useWheelSegments, useWheelStatus, type WheelSegment } from "@/api/wheel";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GOLD_LT = "#FBE08A";
const GOLD_DK = "#B8860B";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";

const PALETTE = ["#8B1E2D", "#2D7D46", "#2952A3", "#B8860B", "#5B2A86", "#0E7490"];
const CONFETTI_COLORS = [GOLD, GREEN, "#F87171", "#2952A3", GOLD_LT, CLOUD];

// ── Geometry helpers ──────────────────────────────────────
/** Point on a circle at `angle` degrees measured clockwise from the top. */
const polar = (cx: number, cy: number, r: number, angle: number): [number, number] => {
  const a = (angle * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
};

const slicePath = (cx: number, cy: number, r: number, start: number, end: number) => {
  const [x1, y1] = polar(cx, cy, r, start);
  const [x2, y2] = polar(cx, cy, r, end);
  const largeArc = end - start > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
};

const isLight = (hex: string): boolean => {
  const m = hex.replace("#", "");
  if (m.length < 6) return false;
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
};

const colorFor = (seg: WheelSegment, i: number) => seg.color || PALETTE[i % PALETTE.length];
const truncate = (s: string, n = 18) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

// ── The wheel drawing ─────────────────────────────────────
const Wheel = ({ segments, size, rotation }: { segments: WheelSegment[]; size: number; rotation: SharedValue<number> }) => {
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 2;
  const rBezel = rOuter - 7;
  const rSlice = rOuter - 14;
  const rHub = size < 300 ? 27 : 32;
  const seg = segments.length ? 360 / segments.length : 360;

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, spinStyle]}>
      <Svg width={size} height={size}>
        <Defs>
          <SvgLinearGradient id="bezel" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={GOLD_LT} />
            <Stop offset="0.5" stopColor={GOLD} />
            <Stop offset="1" stopColor={GOLD_DK} />
          </SvgLinearGradient>
          <RadialGradient id="gloss" cx="0.5" cy="0.32" r="0.72">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.20" />
            <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.05" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="vignette" cx="0.5" cy="0.5" r="0.5">
            <Stop offset="0.6" stopColor="#000000" stopOpacity="0" />
            <Stop offset="1" stopColor="#000000" stopOpacity="0.35" />
          </RadialGradient>
          <RadialGradient id="hub" cx="0.5" cy="0.4" r="0.6">
            <Stop offset="0" stopColor="#2A2333" />
            <Stop offset="1" stopColor={DARK} />
          </RadialGradient>
        </Defs>

        {/* Slices */}
        {segments.map((s, i) => {
          const start = i * seg;
          const end = (i + 1) * seg;
          const fill = colorFor(s, i);
          const mid = start + seg / 2;
          const [tx, ty] = polar(cx, cy, rSlice * 0.6, mid);
          let rot = mid - 90;
          while (rot > 90) rot -= 180;
          while (rot < -90) rot += 180;
          const fg = isLight(fill) ? DARK : CLOUD;
          return (
            <G key={s.id}>
              <Path d={slicePath(cx, cy, rSlice, start, end)} fill={fill} stroke="rgba(0,0,0,0.28)" strokeWidth={1.5} />
              <SvgText
                x={tx}
                y={ty}
                fill={fg}
                fontSize={size < 300 ? 11 : 12.5}
                fontFamily="LatoBold"
                textAnchor="middle"
                transform={`rotate(${rot}, ${tx}, ${ty})`}
              >
                {truncate(s.label)}
              </SvgText>
            </G>
          );
        })}

        {/* Sheen + vignette for depth */}
        <Circle cx={cx} cy={cy} r={rSlice} fill="url(#gloss)" />
        <Circle cx={cx} cy={cy} r={rSlice} fill="url(#vignette)" />

        {/* Gold bezel ring */}
        <Circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={2} />
        <Circle cx={cx} cy={cy} r={rBezel} fill="none" stroke="url(#bezel)" strokeWidth={11} />
        <Circle cx={cx} cy={cy} r={rBezel - 6} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={1.5} />

        {/* Rim peg-lights */}
        {segments.map((_, i) => {
          const [px, py] = polar(cx, cy, rBezel, i * seg);
          return <Circle key={`peg-${i}`} cx={px} cy={py} r={size < 300 ? 3 : 3.6} fill={i % 2 === 0 ? CLOUD : GOLD_DK} stroke="rgba(0,0,0,0.4)" strokeWidth={0.75} />;
        })}

        {/* Hub — dark disc + gold ring; the PL Showet logo is overlaid on top, upright. */}
        <Circle cx={cx} cy={cy} r={rHub} fill="url(#hub)" stroke="url(#bezel)" strokeWidth={3} />
        <Circle cx={cx} cy={cy} r={rHub - 6} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={1} />
      </Svg>
    </Animated.View>
  );
};

// ── Confetti burst (win celebration) ──────────────────────
const ConfettiPiece = ({ index }: { index: number }) => {
  const p = useSharedValue(0);
  const { dx, dy, rotEnd, size, color, delay } = useMemo(() => {
    const angle = (-90 + (Math.random() * 150 - 75)) * (Math.PI / 180); // upward spread
    const dist = 90 + Math.random() * 150;
    return {
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      rotEnd: Math.random() * 720 - 360,
      size: 7 + Math.random() * 6,
      color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      delay: Math.random() * 140,
    };
  }, [index]);

  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }));
  }, [delay, p]);

  const st = useAnimatedStyle(() => ({
    opacity: p.value < 0.8 ? 1 : Math.max(0, 1 - (p.value - 0.8) / 0.2),
    transform: [
      { translateX: p.value * dx },
      { translateY: p.value * dy + p.value * p.value * 190 }, // gravity
      { rotate: `${p.value * rotEnd}deg` },
    ],
  }));

  return <Animated.View style={[{ position: "absolute", width: size, height: size * 0.6, borderRadius: 2, backgroundColor: color }, st]} />;
};

const ConfettiBurst = () => (
  <View pointerEvents="none" style={styles.confetti}>
    {Array.from({ length: 20 }).map((_, i) => (
      <ConfettiPiece key={i} index={i} />
    ))}
  </View>
);

// ── Result modal (scaled pop-in + confetti on win) ────────
const ResultModal = ({ result, onClose }: { result: { label: string; is_win: boolean }; onClose: () => void }) => {
  const enter = useSharedValue(0);
  useEffect(() => {
    enter.value = withTiming(1, { duration: 340, easing: Easing.out(Easing.back(1.5)) });
  }, [enter]);
  const cardStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, enter.value * 1.4), transform: [{ scale: 0.82 + enter.value * 0.18 }] }));

  return (
    <Pressable style={styles.overlay} onPress={onClose}>
      {result.is_win && <ConfettiBurst />}
      <Animated.View style={[styles.resultCard, cardStyle]}>
        <View style={[styles.resultIcon, { backgroundColor: result.is_win ? "rgba(74,222,128,0.14)" : "rgba(242,201,76,0.12)" }]}>
          <IconGiftFilled size={34} color={result.is_win ? GREEN : GOLD} />
        </View>
        <Text style={styles.resultTitle}>{result.is_win ? "Tillykke! 🎉" : "Ingen gevinst"}</Text>
        <Text style={styles.resultLabel}>{result.is_win ? `Du vandt: ${result.label}` : `${result.label} — prøv igen næste uge!`}</Text>
        {result.is_win && <Text style={styles.resultSub}>Vi kontakter dig om din præmie. 🏆</Text>}
        <Pressable style={styles.resultBtn} onPress={onClose}>
          <Text style={styles.resultBtnText}>Luk</Text>
        </Pressable>
      </Animated.View>
    </Pressable>
  );
};

export default function LykkehjulPage() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 700;
  const wheelSize = Math.min(isDesktop ? 380 : 320, width - 72);

  const { data: profile } = useUserProfile();
  const isMember = !!profile?.is_member;

  const { data: segments = [], isLoading: loadingSegments } = useWheelSegments();
  const { data: status } = useWheelStatus();
  const spin = useSpinWheel();

  const rotation = useSharedValue(0);
  const pointerKick = useSharedValue(0);
  const glow = useSharedValue(0.25);
  const btnPulse = useSharedValue(1);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ label: string; is_win: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const alreadySpun = status?.hasSpunThisWeek ?? false;
  const seg = segments.length ? 360 / segments.length : 360;
  const canSpin = isMember && !spinning && !alreadySpun && segments.length > 0;

  // Ratcheting pointer — kick each time a peg crosses the top.
  useAnimatedReaction(
    () => rotation.value,
    (cur, prev) => {
      if (prev == null || seg <= 0) return;
      if (Math.floor(cur / seg) !== Math.floor(prev / seg)) {
        pointerKick.value = withSequence(
          withTiming(-15, { duration: 45 }),
          withTiming(0, { duration: 150, easing: Easing.elastic(1.6) })
        );
      }
    },
    [seg]
  );

  // Idle attention — breathing glow + button pulse when a spin is available.
  useEffect(() => {
    if (canSpin) {
      glow.value = withRepeat(withTiming(0.75, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1, true);
      btnPulse.value = withRepeat(withTiming(1.04, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true);
    } else {
      glow.value = withTiming(spinning ? 0.85 : 0.18, { duration: 400 });
      btnPulse.value = withTiming(1, { duration: 200 });
    }
  }, [canSpin, spinning, glow, btnPulse]);

  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));
  const pointerStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${pointerKick.value}deg` }] }));
  const btnPulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: btnPulse.value }] }));

  const lockedNote = useMemo(() => {
    if (!isMember) return null;
    if (alreadySpun && status?.lastSpin) {
      return status.lastSpin.is_win
        ? `Du vandt “${status.lastSpin.label}” i denne uge — vi kontakter dig. Kom tilbage på mandag for et nyt spin!`
        : "Du har brugt dit spin i denne uge. Kom tilbage på mandag for et nyt forsøg!";
    }
    return null;
  }, [isMember, alreadySpun, status?.lastSpin]);

  const onSpin = async () => {
    if (!canSpin) return;
    setError(null);
    setResult(null);
    setSpinning(true);
    try {
      const res = await spin.mutateAsync();
      const idx = segments.findIndex((s) => s.id === res.segment_id);
      const landIdx = idx >= 0 ? idx : 0;
      // Land the winning slice centre under the top pointer after several turns.
      const target = 360 * 6 - (landIdx * seg + seg / 2);
      rotation.value = withSequence(
        // Anticipation: small wind-back.
        withTiming(-18, { duration: 280, easing: Easing.out(Easing.quad) }),
        // Big spin with a slight overshoot past the target.
        withTiming(target + 9, { duration: 4300, easing: Easing.out(Easing.cubic) }),
        // Settle back onto the target — a satisfying final tick.
        withTiming(target, { duration: 520, easing: Easing.inOut(Easing.quad) }, (finished) => {
          if (finished) {
            runOnJS(setSpinning)(false);
            runOnJS(setResult)({ label: res.label, is_win: res.is_win });
          }
        })
      );
    } catch (e) {
      setSpinning(false);
      setError(e instanceof Error ? e.message : "Noget gik galt. Prøv igen.");
    }
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / LYKKEHJUL</Text>
        <Text style={styles.h1}>Lykkehjul</Text>
        <Text style={styles.subtitle}>Drej hjulet én gang om ugen og vind fede præmier. Held og lykke!</Text>

        {!isMember ? (
          <View style={styles.lockedCard}>
            <View style={styles.lockedIcon}>
              <IconLock size={24} color={GOLD} />
            </View>
            <Text style={styles.lockedTitle}>Kun for medlemmer</Text>
            <Text style={styles.lockedText}>Bliv medlem af PL Showet for at dreje lykkehjulet og vinde præmier hver uge.</Text>
            <Pressable style={styles.cta} onPress={() => router.push("/member" as any)}>
              <Text style={styles.ctaText}>Bliv medlem</Text>
            </Pressable>
          </View>
        ) : loadingSegments ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GOLD} />
          </View>
        ) : segments.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Der er ikke noget lykkehjul lige nu — kom snart tilbage!</Text>
          </View>
        ) : (
          <View style={styles.wheelBlock}>
            <View style={[styles.wheelWrap, { width: wheelSize, height: wheelSize + 22 }]}>
              <Animated.View style={[styles.glow, { width: wheelSize, height: wheelSize, top: 22 }, glowStyle]} />
              <View style={styles.pointerWrap}>
                <Animated.View style={[styles.pointerPivot, pointerStyle]}>
                  <View style={styles.pointer} />
                  <View style={styles.pointerCap} />
                </Animated.View>
              </View>
              <View style={styles.wheelShadow}>
                <Wheel segments={segments} size={wheelSize} rotation={rotation} />
              </View>
              {/* Upright PL Showet logo on the hub (doesn't spin with the wheel) */}
              <View style={[styles.logoHub, { top: 22, width: wheelSize, height: wheelSize }]} pointerEvents="none">
                <Image source={{ uri: "/images/pllogo.png" }} style={styles.logoImg} resizeMode="contain" />
              </View>
            </View>

            <Animated.View style={btnPulseStyle}>
              <Pressable style={[styles.spinBtn, !canSpin && styles.spinBtnDisabled]} onPress={onSpin} disabled={!canSpin}>
                <IconRotateClockwise2 size={20} color={canSpin ? DARK : GRAY} />
                <Text style={[styles.spinBtnText, !canSpin && styles.spinBtnTextDisabled]}>
                  {spinning ? "Drejer…" : alreadySpun ? "Brugt denne uge" : "DREJ HJULET"}
                </Text>
              </Pressable>
            </Animated.View>

            {lockedNote && <Text style={styles.note}>{lockedNote}</Text>}
            {error && <Text style={styles.error}>{error}</Text>}
          </View>
        )}
      </View>

      {/* Result overlay */}
      {result && <ResultModal result={result} onClose={() => setResult(null)} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: {
    _web: { maxWidth: 900, marginHorizontal: "auto" as any, width: "100%", paddingHorizontal: 40, paddingTop: 32 },
  },
  breadcrumb: { fontFamily: "LatoBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "GoboldBold", fontSize: 32, color: CLOUD, marginBottom: 10 },
  subtitle: { fontFamily: "Lato", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 28, maxWidth: 560 },

  wheelBlock: { alignItems: "center", gap: 26 },
  wheelWrap: { alignItems: "center", justifyContent: "flex-end", alignSelf: "center" },
  glow: {
    position: "absolute",
    borderRadius: 999,
    _web: { boxShadow: `0 0 60px 10px rgba(242,201,76,0.45)` as any },
  },
  wheelShadow: {
    _web: { filter: "drop-shadow(0 18px 34px rgba(0,0,0,0.55))" as any },
  },
  logoHub: {
    position: "absolute",
    left: 0,
    zIndex: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: {
    width: 48,
    height: 48,
    _web: { filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" as any },
  },
  pointerWrap: {
    position: "absolute",
    top: 0,
    zIndex: 6,
    alignItems: "center",
  },
  pointerPivot: {
    alignItems: "center",
    _web: { transformOrigin: "50% 100%" as any, filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.5))" as any },
  },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 13,
    borderRightWidth: 13,
    borderTopWidth: 26,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: GOLD,
  },
  pointerCap: {
    position: "absolute",
    top: -8,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: GOLD_LT,
    borderWidth: 2,
    borderColor: GOLD_DK,
  },

  spinBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 34,
    _web: { cursor: "pointer" as any, boxShadow: "0 8px 22px rgba(242,201,76,0.28)" as any },
  },
  spinBtnDisabled: { backgroundColor: "rgba(255,255,255,0.08)", _web: { cursor: "not-allowed" as any, boxShadow: "none" as any } },
  spinBtnText: { fontFamily: "GoboldBold", fontSize: 17, letterSpacing: 1, color: DARK },
  spinBtnTextDisabled: { color: GRAY },

  note: { fontFamily: "Lato", fontSize: 13.5, color: GRAY, textAlign: "center", lineHeight: 20, maxWidth: 420 },
  error: { fontFamily: "LatoBold", fontSize: 13, color: "#F87171", textAlign: "center" },

  loading: { paddingVertical: 60, alignItems: "center" },
  emptyState: {
    backgroundColor: PANEL,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 28,
    alignItems: "center",
  },
  emptyText: { fontFamily: "Lato", fontSize: 14, color: GRAY, textAlign: "center" },

  lockedCard: {
    backgroundColor: PANEL,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 32,
    alignItems: "center",
    gap: 12,
  },
  lockedIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  lockedTitle: { fontFamily: "GoboldBold", fontSize: 22, color: CLOUD },
  lockedText: { fontFamily: "Lato", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 21, maxWidth: 380 },
  cta: { marginTop: 8, backgroundColor: GOLD, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 30, _web: { cursor: "pointer" as any } },
  ctaText: { fontFamily: "GoboldBold", fontSize: 15, letterSpacing: 0.5, color: DARK },

  confetti: { position: "absolute", top: "38%", left: "50%", width: 0, height: 0, zIndex: 30 },

  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(6,4,10,0.82)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    zIndex: 20,
    _web: { position: "fixed" as any, backdropFilter: "blur(3px)" as any },
  },
  resultCard: {
    backgroundColor: PANEL,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.35)",
    padding: 32,
    alignItems: "center",
    gap: 12,
    maxWidth: 380,
    width: "100%",
    boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
  },
  resultIcon: { width: 68, height: 68, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  resultTitle: { fontFamily: "GoboldBold", fontSize: 26, color: CLOUD, textAlign: "center" },
  resultLabel: { fontFamily: "LatoBold", fontSize: 16, color: CLOUD, textAlign: "center", lineHeight: 23 },
  resultSub: { fontFamily: "Lato", fontSize: 13.5, color: GRAY, textAlign: "center" },
  resultBtn: { marginTop: 10, backgroundColor: GOLD, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 40, _web: { cursor: "pointer" as any } },
  resultBtnText: { fontFamily: "GoboldBold", fontSize: 15, color: DARK, letterSpacing: 0.5 },
});
