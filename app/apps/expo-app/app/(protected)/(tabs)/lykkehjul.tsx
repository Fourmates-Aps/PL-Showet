import { useState } from "react";
import { ActivityIndicator, Image, Modal, Pressable, useWindowDimensions, View } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import { StyleSheet } from "react-native-unistyles";
import { IconGiftFilled, IconLock, IconRotateClockwise2 } from "@tabler/icons-react-native";
import { Content } from "@/components/Content";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { useUserProfile } from "@/api/profile";
import { useSpinWheel, useWheelSegments, useWheelStatus, type WheelSegment } from "@/api/wheel";

const DARK = "#0E0A16";
const GOLD = "#D0AE55";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const GREEN = "#4ADE80";
const PALETTE = ["#8B1E2D", "#2D7D46", "#2952A3", "#B8860B", "#5B2A86", "#0E7490"];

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
              <SvgText x={tx} y={ty} fill={fg} fontSize={size < 300 ? 11 : 12.5} fontFamily="LatoBold" textAnchor="middle" transform={`rotate(${rot}, ${tx}, ${ty})`}>
                {truncate(s.label)}
              </SvgText>
            </G>
          );
        })}
        <Circle cx={cx} cy={cy} r={r} fill="none" stroke={GOLD} strokeWidth={4} />
        <Circle cx={cx} cy={cy} r={26} fill={DARK} stroke={GOLD} strokeWidth={3} />
      </Svg>
    </Animated.View>
  );
};

export default function LykkehjulScreen() {
  const { width } = useWindowDimensions();
  const wheelSize = Math.min(320, width - 72);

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

  const lockedNote =
    isMember && alreadySpun && status?.lastSpin
      ? status.lastSpin.is_win
        ? `Du vandt “${status.lastSpin.label}” i denne uge — vi kontakter dig. Kom tilbage på mandag!`
        : "Du har brugt dit spin i denne uge. Kom tilbage på mandag for et nyt forsøg!"
      : null;

  const onSpin = async () => {
    if (!canSpin) return;
    setError(null);
    setResult(null);
    setSpinning(true);
    try {
      const res = await spin.mutateAsync();
      const idx = segments.findIndex((s) => s.id === res.segment_id);
      const landIdx = idx >= 0 ? idx : 0;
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
    <Screen variant="bare">
      <Content>
        <Text variant="h2">Lykkehjul</Text>
        <Text variant="body" color="secondary">
          Drej hjulet én gang om ugen og vind fede præmier. Held og lykke!
        </Text>

        {!isMember ? (
          <View style={styles.lockedCard}>
            <View style={styles.lockedIcon}>
              <IconLock size={24} color={GOLD} />
            </View>
            <Text variant="h3">Kun for medlemmer</Text>
            <Text variant="body" color="secondary" style={styles.center}>
              Bliv medlem af PL Showet for at dreje lykkehjulet og vinde præmier hver uge.
            </Text>
          </View>
        ) : loadingSegments ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GOLD} />
          </View>
        ) : segments.length === 0 ? (
          <View style={styles.emptyState}>
            <Text variant="body" color="secondary" style={styles.center}>
              Der er ikke noget lykkehjul lige nu — kom snart tilbage!
            </Text>
          </View>
        ) : (
          <View style={styles.wheelBlock}>
            <View style={styles.wheelWrap}>
              <View style={styles.pointer} />
              <View style={{ width: wheelSize, height: wheelSize }}>
                <Wheel segments={segments} size={wheelSize} rotation={rotation} />
                <View style={styles.logoHub} pointerEvents="none">
                  <Image source={{ uri: "/images/pllogo.png" }} style={styles.logoImg} resizeMode="contain" />
                </View>
              </View>
            </View>

            <Pressable style={[styles.spinBtn, !canSpin && styles.spinBtnDisabled]} onPress={onSpin} disabled={!canSpin}>
              <IconRotateClockwise2 size={20} color={canSpin ? DARK : GRAY} />
              <Text variant="body" style={[styles.spinBtnText, !canSpin && styles.spinBtnTextDisabled]}>
                {spinning ? "Drejer…" : alreadySpun ? "Brugt denne uge" : "DREJ HJULET"}
              </Text>
            </Pressable>

            {lockedNote && (
              <Text variant="body" color="secondary" style={styles.center}>
                {lockedNote}
              </Text>
            )}
            {error && (
              <Text variant="body" style={styles.error}>
                {error}
              </Text>
            )}
          </View>
        )}
      </Content>

      <Modal visible={!!result} transparent animationType="fade" onRequestClose={() => setResult(null)}>
        <Pressable style={styles.overlay} onPress={() => setResult(null)}>
          <View style={styles.resultCard}>
            <View style={[styles.resultIcon, { backgroundColor: result?.is_win ? "rgba(74,222,128,0.14)" : "rgba(208,174,85,0.12)" }]}>
              <IconGiftFilled size={34} color={result?.is_win ? GREEN : GOLD} />
            </View>
            <Text variant="h2" style={styles.center}>
              {result?.is_win ? "Tillykke! 🎉" : "Ingen gevinst"}
            </Text>
            <Text variant="body" style={styles.center}>
              {result?.is_win ? `Du vandt: ${result?.label}` : `${result?.label} — prøv igen næste uge!`}
            </Text>
            {result?.is_win && (
              <Text variant="body" color="secondary" style={styles.center}>
                Vi kontakter dig om din præmie. 🏆
              </Text>
            )}
            <Pressable style={styles.resultBtn} onPress={() => setResult(null)}>
              <Text variant="body" style={styles.resultBtnText}>
                Luk
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  wheelBlock: { alignItems: "center", gap: 24, marginTop: 28 },
  wheelWrap: { alignItems: "center", justifyContent: "center", paddingTop: 18 },
  logoHub: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  logoImg: { width: 48, height: 48 },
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
  },
  spinBtnDisabled: { backgroundColor: "rgba(255,255,255,0.08)" },
  spinBtnText: { color: DARK, fontWeight: "700", letterSpacing: 1 },
  spinBtnTextDisabled: { color: GRAY },
  error: { color: "#F87171", textAlign: "center", fontWeight: "700" },
  loading: { paddingVertical: 60, alignItems: "center" },
  emptyState: {
    backgroundColor: "#1C1625",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 28,
    alignItems: "center",
    marginTop: 24,
  },
  lockedCard: {
    backgroundColor: "#1C1625",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 32,
    alignItems: "center",
    gap: 12,
    marginTop: 24,
  },
  lockedIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: "rgba(208,174,85,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(6,4,10,0.82)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  resultCard: {
    backgroundColor: "#1C1625",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(208,174,85,0.35)",
    padding: 32,
    alignItems: "center",
    gap: 12,
    maxWidth: 380,
    width: "100%",
  },
  resultIcon: { width: 68, height: 68, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  resultBtn: { marginTop: 10, backgroundColor: GOLD, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 40 },
  resultBtnText: { color: DARK, fontWeight: "700", letterSpacing: 0.5 },
});
