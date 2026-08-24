import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Image, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import { StyleSheet } from "react-native-unistyles";
import { IconClockHour3, IconTrophyFilled } from "@tabler/icons-react-native";
import { Content } from "@/components/Content";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { useUserProfile } from "@/api/profile";
import { useIsMember } from "@/utils/useUserProfile";
import { useCurrentDraw, useDrawHistory, type HistoryEntry } from "@/api/draws";
import { ClubBox } from "@/components/ClubBox";
import { clubs, type ClubName } from "@/types/club";

const DARK = "#0E0A16";
const GOLD = "#D0AE55";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const GREEN = "#4ADE80";
const DECOR = ["#8B1E2D", GOLD, "#2952A3", "#2D7D46", "#5B2A86", GOLD, "#0E7490", "#B8860B"];

const polar = (cx: number, cy: number, r: number, angle: number): [number, number] => {
  const a = (angle * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
};
const slicePath = (cx: number, cy: number, r: number, start: number, end: number) => {
  const [x1, y1] = polar(cx, cy, r, start);
  const [x2, y2] = polar(cx, cy, r, end);
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
};
const maskName = (name: string | null): string => {
  if (!name || !name.trim()) return "En heldig vinder";
  const parts = name.trim().split(/\s+/);
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
};
const drawTimeLabel = (iso: string) =>
  new Date(iso).toLocaleString("da-DK", { timeZone: "Europe/Copenhagen", weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const historyDate = (iso: string) =>
  new Date(iso).toLocaleDateString("da-DK", { timeZone: "Europe/Copenhagen", day: "numeric", month: "short", year: "numeric" });
const pad = (n: number) => String(n).padStart(2, "0");

const Countdown = ({ target }: { target: number }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const ms = Math.max(0, target - now);
  const d = Math.floor(ms / 86_400_000);
  const h = Math.floor((ms % 86_400_000) / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const cells = d > 0 ? [[d, "DAGE"], [h, "TIMER"], [m, "MIN"], [s, "SEK"]] : [[h, "TIMER"], [m, "MIN"], [s, "SEK"]];
  return (
    <View style={styles.countRow}>
      {cells.map(([v, label], i) => (
        <View key={i} style={styles.countCell}>
          <Text variant="h2" style={styles.countNum}>
            {pad(v as number)}
          </Text>
          <Text variant="body" style={styles.countLabel}>
            {label as string}
          </Text>
        </View>
      ))}
    </View>
  );
};

const DecorWheel = ({ size, rotation }: { size: number; rotation: SharedValue<number> }) => {
  const cx = size / 2;
  const cy = size / 2;
  const rSlice = size / 2 - 10;
  const seg = 360 / DECOR.length;
  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));
  return (
    <Animated.View style={[{ width: size, height: size }, spinStyle]}>
      <Svg width={size} height={size}>
        {DECOR.map((c, i) => (
          <Path key={i} d={slicePath(cx, cy, rSlice, i * seg, (i + 1) * seg)} fill={c} stroke="rgba(0,0,0,0.28)" strokeWidth={1.5} />
        ))}
        <Circle cx={cx} cy={cy} r={rSlice} fill="none" stroke={GOLD} strokeWidth={4} />
        <Circle cx={cx} cy={cy} r={26} fill={DARK} stroke={GOLD} strokeWidth={3} />
      </Svg>
    </Animated.View>
  );
};

const HallOfFame = ({ entries }: { entries: HistoryEntry[] }) => {
  if (entries.length === 0) return null;
  return (
    <View style={styles.hof}>
      <Text variant="body" style={styles.hofTitle}>
        TIDLIGERE VINDERE
      </Text>
      <View style={styles.hofList}>
        {entries.map((e, i) => (
          <View key={`${e.prize_id}-${i}`} style={styles.hofRow}>
            <View style={styles.hofMedal}>
              <IconTrophyFilled size={16} color={GOLD} />
            </View>
            <View style={styles.hofText}>
              <Text variant="body" style={styles.hofName}>
                {maskName(e.winner_name)}
              </Text>
              <Text variant="body" color="secondary" numberOfLines={1}>
                {e.title}
              </Text>
            </View>
            <Text variant="body" color="secondary" style={styles.hofDate}>
              {historyDate(e.executed_at)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

export default function LykkehjulScreen() {
  const { width } = useWindowDimensions();
  const wheelSize = Math.min(300, width - 96);

  const { data: profile } = useUserProfile();
  const isMember = useIsMember();

  const { data: current, isLoading } = useCurrentDraw();
  const { data: history = [] } = useDrawHistory();

  const prize = current?.prize ?? null;
  const winner = current?.result?.winner_name ?? null;
  const winnerClub = current?.result?.winner_fan_of ?? null;
  // clubs[code] directly, not getClub(): getClub() falls back to a real crest
  // (Wolves) for unknown codes, which would show the wrong badge.
  const winnerCrest = winnerClub ? clubs[winnerClub as ClubName]?.logo : undefined;

  const [tick, setTick] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const drawPassed = prize ? new Date(prize.draw_time).getTime() <= tick : false;
  const phase: "none" | "countdown" | "drawing" | "result" = useMemo(() => {
    if (!prize) return "none";
    if (prize.status === "completed" && winner) return "result";
    if (prize.status === "drawing" || (prize.status === "scheduled" && drawPassed)) return "drawing";
    return "countdown";
  }, [prize, winner, drawPassed]);

  const rotation = useSharedValue(0);
  const spinningRef = useRef(false);
  useEffect(() => {
    if (phase === "drawing" && !spinningRef.current) {
      spinningRef.current = true;
      rotation.value = withRepeat(withTiming(rotation.value + 360, { duration: 1100, easing: Easing.linear }), -1, false);
    }
    if (phase !== "drawing") spinningRef.current = false;
  }, [phase, rotation]);

  return (
    <Screen variant="bare">
      <Content>
        <Text variant="h2">Ugentlig lodtrækninger</Text>
        <Text variant="body" color="secondary">
          Hver uge trækker vi en heldig vinder blandt alle medlemmer. Du er automatisk med!
        </Text>

        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={GOLD} />
          </View>
        ) : !isMember ? (
          <View style={styles.card}>
            <Text variant="h3">Kun for medlemmer</Text>
            <Text variant="body" color="secondary" style={styles.center}>
              Bliv medlem af PL Showet, så er du automatisk med i den ugentlige lodtrækning.
            </Text>
          </View>
        ) : phase === "none" ? (
          <View style={styles.card}>
            <Text variant="body" color="secondary" style={styles.center}>
              Der er ingen aktiv lodtrækning lige nu — hold øje, en ny er på vej!
            </Text>
          </View>
        ) : (
          <View style={styles.card}>
            <Text variant="body" style={styles.eyebrow}>
              UGENS PRÆMIE
            </Text>
            <Text variant="h2" style={styles.center}>
              {prize?.title}
            </Text>
            {!!prize?.description && (
              <Text variant="body" color="secondary" style={styles.center}>
                {prize.description}
              </Text>
            )}

            {phase === "countdown" && prize && (
              <View style={styles.stateBlock}>
                <View style={styles.metaRow}>
                  <View style={styles.metaChip}>
                    <IconClockHour3 size={15} color={GOLD} />
                    <Text variant="body" style={styles.metaText}>
                      {drawTimeLabel(prize.draw_time)}
                    </Text>
                  </View>
                </View>
                <Countdown target={new Date(prize.draw_time).getTime()} />
                <Text variant="body" style={styles.entered}>
                  ✓ Du er automatisk med i trækningen
                </Text>
              </View>
            )}

            {phase === "drawing" && (
              <View style={styles.stateBlock}>
                <View style={{ width: wheelSize, height: wheelSize }}>
                  <DecorWheel size={wheelSize} rotation={rotation} />
                  <View style={styles.logoHub} pointerEvents="none">
                    <Image source={{ uri: "/images/pllogo.png" }} style={styles.logoImg} resizeMode="contain" />
                  </View>
                </View>
                <Text variant="h3">Trækningen er i gang…</Text>
              </View>
            )}

            {phase === "result" && (
              <View style={styles.stateBlock}>
                {/* The winner's club crest when they have one, else the coloured
                    club box, else the trophy for members who support no club. */}
                <View style={styles.resultIcon}>
                  {winnerCrest ? (
                    <Image source={winnerCrest} style={styles.resultCrest} resizeMode="contain" />
                  ) : winnerClub ? (
                    <ClubBox code={winnerClub as ClubName} size={46} />
                  ) : (
                    <IconTrophyFilled size={34} color={GOLD} />
                  )}
                </View>
                <Text variant="body" style={styles.eyebrow}>
                  UGENS VINDER
                </Text>
                <Text variant="h2" style={styles.center}>
                  {maskName(winner)}
                </Text>
                <Text variant="body" color="secondary" style={styles.center}>
                  Tillykke! 🎉 Vinderen kontaktes direkte.
                </Text>
              </View>
            )}
          </View>
        )}

        <HallOfFame entries={history} />
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: "center" },
  loading: { paddingVertical: 60, alignItems: "center" },
  card: {
    backgroundColor: "#1C1625",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 26,
    alignItems: "center",
    gap: 10,
    marginTop: 24,
  },
  eyebrow: { color: GOLD, letterSpacing: 1.5, fontWeight: "700" },
  stateBlock: { alignItems: "center", gap: 16, marginTop: 18, width: "100%" },
  metaRow: { flexDirection: "row", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  metaChip: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "rgba(0,0,0,0.3)", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14 },
  metaText: { color: CLOUD, fontWeight: "700", fontSize: 12.5 },
  countRow: { flexDirection: "row", gap: 12 },
  countCell: { backgroundColor: DARK, borderRadius: 14, borderWidth: 1, borderColor: "rgba(208,174,85,0.25)", paddingVertical: 14, paddingHorizontal: 18, alignItems: "center", minWidth: 72 },
  countNum: { color: GOLD },
  countLabel: { color: GRAY, letterSpacing: 1.2, fontSize: 10 },
  entered: { color: GREEN, fontWeight: "700" },
  logoHub: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  logoImg: { width: 44, height: 44 },
  resultIcon: { width: 68, height: 68, borderRadius: 20, backgroundColor: "rgba(208,174,85,0.14)", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  resultCrest: { width: 46, height: 46 },
  hof: { marginTop: 30 },
  hofTitle: { color: GOLD, letterSpacing: 1.5, fontWeight: "700", marginBottom: 12 },
  hofList: { gap: 10 },
  hofRow: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#1C1625", borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", paddingVertical: 12, paddingHorizontal: 16 },
  hofMedal: { width: 34, height: 34, borderRadius: 9, backgroundColor: "rgba(208,174,85,0.12)", alignItems: "center", justifyContent: "center" },
  hofText: { flex: 1, minWidth: 0 },
  hofName: { color: CLOUD, fontWeight: "700" },
  hofDate: { color: GRAY, fontSize: 11.5 },
});
