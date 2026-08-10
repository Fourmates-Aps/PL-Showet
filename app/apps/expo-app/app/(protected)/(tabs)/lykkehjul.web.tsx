import { useMemo, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens (index.web.tsx) which use RN Text directly.
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import { router } from "expo-router";
import { StyleSheet } from "react-native-unistyles";
import { IconGiftFilled, IconLock, IconRotateClockwise2 } from "@tabler/icons-react-native";
import { useUserProfile } from "@/api/profile";
import { useSpinWheel, useWheelSegments, useWheelStatus, type WheelSegment } from "@/api/wheel";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";

const PALETTE = ["#8B1E2D", "#2D7D46", "#2952A3", "#B8860B", "#5B2A86", "#0E7490"];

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
  const r = size / 2 - 4;
  const seg = segments.length ? 360 / segments.length : 360;

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, spinStyle]}>
      <Svg width={size} height={size}>
        {segments.map((s, i) => {
          const start = i * seg;
          const end = (i + 1) * seg;
          const fill = colorFor(s, i);
          const mid = start + seg / 2;
          const [tx, ty] = polar(cx, cy, r * 0.56, mid);
          let rot = mid - 90;
          while (rot > 90) rot -= 180;
          while (rot < -90) rot += 180;
          const fg = isLight(fill) ? DARK : CLOUD;
          return (
            <G key={s.id}>
              <Path d={slicePath(cx, cy, r, start, end)} fill={fill} stroke="rgba(0,0,0,0.25)" strokeWidth={1.5} />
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
        {/* Rim + hub */}
        <Circle cx={cx} cy={cy} r={r} fill="none" stroke={GOLD} strokeWidth={4} />
        <Circle cx={cx} cy={cy} r={26} fill={DARK} stroke={GOLD} strokeWidth={3} />
        <SvgText x={cx} y={cy + 5} fill={GOLD} fontSize={15} fontFamily="GoboldBold" textAnchor="middle">
          PL
        </SvgText>
      </Svg>
    </Animated.View>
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
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<{ label: string; is_win: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const alreadySpun = status?.hasSpunThisWeek ?? false;
  const seg = segments.length ? 360 / segments.length : 360;

  const canSpin = isMember && !spinning && !alreadySpun && segments.length > 0;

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
      // Bring the winning slice centre under the top pointer, after 6 full turns.
      const target = 360 * 6 - (landIdx * seg + seg / 2);
      rotation.value = withTiming(target, { duration: 4200, easing: Easing.out(Easing.cubic) }, (finished) => {
        if (finished) {
          runOnJS(setSpinning)(false);
          runOnJS(setResult)({ label: res.label, is_win: res.is_win });
        }
      });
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
            <View style={styles.wheelWrap}>
              <View style={styles.pointer} />
              <Wheel segments={segments} size={wheelSize} rotation={rotation} />
            </View>

            <Pressable style={[styles.spinBtn, !canSpin && styles.spinBtnDisabled]} onPress={onSpin} disabled={!canSpin}>
              <IconRotateClockwise2 size={20} color={canSpin ? DARK : GRAY} />
              <Text style={[styles.spinBtnText, !canSpin && styles.spinBtnTextDisabled]}>
                {spinning ? "Drejer…" : alreadySpun ? "Brugt denne uge" : "DREJ HJULET"}
              </Text>
            </Pressable>

            {lockedNote && <Text style={styles.note}>{lockedNote}</Text>}
            {error && <Text style={styles.error}>{error}</Text>}
          </View>
        )}
      </View>

      {/* Result overlay */}
      {result && (
        <Pressable style={styles.overlay} onPress={() => setResult(null)}>
          <View style={styles.resultCard}>
            <View style={[styles.resultIcon, { backgroundColor: result.is_win ? "rgba(74,222,128,0.14)" : "rgba(242,201,76,0.12)" }]}>
              <IconGiftFilled size={34} color={result.is_win ? GREEN : GOLD} />
            </View>
            <Text style={styles.resultTitle}>{result.is_win ? "Tillykke! 🎉" : "Ingen gevinst"}</Text>
            <Text style={styles.resultLabel}>
              {result.is_win ? `Du vandt: ${result.label}` : `${result.label} — prøv igen næste uge!`}
            </Text>
            {result.is_win && <Text style={styles.resultSub}>Vi kontakter dig om din præmie. 🏆</Text>}
            <Pressable style={styles.resultBtn} onPress={() => setResult(null)}>
              <Text style={styles.resultBtnText}>Luk</Text>
            </Pressable>
          </View>
        </Pressable>
      )}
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

  wheelBlock: { alignItems: "center", gap: 24 },
  wheelWrap: { alignItems: "center", justifyContent: "center", paddingTop: 18 },
  pointer: {
    position: "absolute",
    top: 0,
    zIndex: 5,
    width: 0,
    height: 0,
    borderLeftWidth: 13,
    borderRightWidth: 13,
    borderTopWidth: 22,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: GOLD,
  },

  spinBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 34,
    _web: { cursor: "pointer" as any },
  },
  spinBtnDisabled: { backgroundColor: "rgba(255,255,255,0.08)", _web: { cursor: "not-allowed" as any } },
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
    _web: { position: "fixed" as any },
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
