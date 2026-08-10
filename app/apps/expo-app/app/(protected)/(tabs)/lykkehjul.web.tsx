import { useEffect, useMemo, useRef, useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches sibling web dashboard screens (index.web.tsx) which use RN Text directly.
import { ActivityIndicator, Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Defs, G, LinearGradient as SvgLinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
import { router } from "expo-router";
import { StyleSheet } from "react-native-unistyles";
import { IconClockHour3, IconLock, IconTrophyFilled, IconUsers } from "@tabler/icons-react-native";
import { useUserProfile } from "@/api/profile";
import { useCurrentDraw, useDrawHistory, useParticipantCount, type HistoryEntry } from "@/api/draws";

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GOLD_LT = "#FBE08A";
const GOLD_DK = "#B8860B";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";

const DECOR = ["#8B1E2D", GOLD, "#2952A3", "#2D7D46", "#5B2A86", GOLD, "#0E7490", "#B8860B"];
const CONFETTI_COLORS = [GOLD, GREEN, "#F87171", "#2952A3", GOLD_LT, CLOUD];

// ── Helpers ───────────────────────────────────────────────
const polar = (cx: number, cy: number, r: number, angle: number): [number, number] => {
  const a = (angle * Math.PI) / 180;
  return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
};
const slicePath = (cx: number, cy: number, r: number, start: number, end: number) => {
  const [x1, y1] = polar(cx, cy, r, start);
  const [x2, y2] = polar(cx, cy, r, end);
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`;
};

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

// ── Countdown ─────────────────────────────────────────────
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
  const cells = d > 0 ? [[d, "DAGE"], [h, "TIMER"], [m, "MIN"]] : [[h, "TIMER"], [m, "MIN"], [s, "SEK"]];
  return (
    <View style={styles.countRow}>
      {cells.map(([v, label], i) => (
        <View key={i} style={styles.countCell}>
          <Text style={styles.countNum}>{pad(v as number)}</Text>
          <Text style={styles.countLabel}>{label as string}</Text>
        </View>
      ))}
    </View>
  );
};

// ── Decorative reveal wheel ───────────────────────────────
const DecorWheel = ({ size, rotation }: { size: number; rotation: SharedValue<number> }) => {
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 2;
  const rBezel = rOuter - 7;
  const rSlice = rOuter - 14;
  const rHub = size < 300 ? 27 : 32;
  const n = DECOR.length;
  const seg = 360 / n;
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
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="hub" cx="0.5" cy="0.4" r="0.6">
            <Stop offset="0" stopColor="#2A2333" />
            <Stop offset="1" stopColor={DARK} />
          </RadialGradient>
        </Defs>

        {DECOR.map((c, i) => (
          <Path key={i} d={slicePath(cx, cy, rSlice, i * seg, (i + 1) * seg)} fill={c} stroke="rgba(0,0,0,0.28)" strokeWidth={1.5} />
        ))}
        <Circle cx={cx} cy={cy} r={rSlice} fill="url(#gloss)" />
        <Circle cx={cx} cy={cy} r={rOuter} fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth={2} />
        <Circle cx={cx} cy={cy} r={rBezel} fill="none" stroke="url(#bezel)" strokeWidth={11} />
        {DECOR.map((_, i) => {
          const [px, py] = polar(cx, cy, rBezel, i * seg);
          return <Circle key={`peg-${i}`} cx={px} cy={py} r={size < 300 ? 3 : 3.6} fill={i % 2 === 0 ? CLOUD : GOLD_DK} stroke="rgba(0,0,0,0.4)" strokeWidth={0.75} />;
        })}
        <Circle cx={cx} cy={cy} r={rHub} fill="url(#hub)" stroke="url(#bezel)" strokeWidth={3} />
      </Svg>
    </Animated.View>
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
      delay: Math.random() * 140,
    };
  }, [index]);
  useEffect(() => {
    p.value = withDelay(delay, withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }));
  }, [delay, p]);
  const st = useAnimatedStyle(() => ({
    opacity: p.value < 0.8 ? 1 : Math.max(0, 1 - (p.value - 0.8) / 0.2),
    transform: [{ translateX: p.value * dx }, { translateY: p.value * dy + p.value * p.value * 190 }, { rotate: `${p.value * rotEnd}deg` }],
  }));
  return <Animated.View style={[{ position: "absolute", width: size, height: size * 0.6, borderRadius: 2, backgroundColor: color }, st]} />;
};
const ConfettiBurst = () => (
  <View pointerEvents="none" style={styles.confetti}>
    {Array.from({ length: 22 }).map((_, i) => (
      <ConfettiPiece key={i} index={i} />
    ))}
  </View>
);

// ── Hall of Fame ──────────────────────────────────────────
const HallOfFame = ({ entries }: { entries: HistoryEntry[] }) => {
  if (entries.length === 0) return null;
  return (
    <View style={styles.hof}>
      <Text style={styles.hofTitle}>TIDLIGERE VINDERE</Text>
      <View style={styles.hofList}>
        {entries.map((e, i) => (
          <View key={`${e.prize_id}-${i}`} style={styles.hofRow}>
            <View style={styles.hofMedal}>
              <IconTrophyFilled size={16} color={GOLD} />
            </View>
            <View style={styles.hofText}>
              <Text style={styles.hofName}>{maskName(e.winner_name)}</Text>
              <Text style={styles.hofPrize} numberOfLines={1}>
                {e.title}
              </Text>
            </View>
            <Text style={styles.hofDate}>{historyDate(e.executed_at)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

export default function LykkehjulPage() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 700;
  const wheelSize = Math.min(isDesktop ? 360 : 300, width - 72);

  const { data: profile } = useUserProfile();
  const isMember = !!profile?.is_member;

  const { data: current, isLoading } = useCurrentDraw();
  const { data: participantCount = 0 } = useParticipantCount();
  const { data: history = [] } = useDrawHistory();

  const prize = current?.prize ?? null;
  const winner = current?.result?.winner_name ?? null;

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

  // Spin the wheel continuously while the draw is running.
  const rotation = useSharedValue(0);
  const spinningRef = useRef(false);
  useEffect(() => {
    if (phase === "drawing" && !spinningRef.current) {
      spinningRef.current = true;
      rotation.value = withRepeat(withTiming(rotation.value + 360, { duration: 1100, easing: Easing.linear }), -1, false);
    }
    if (phase !== "drawing") spinningRef.current = false;
  }, [phase, rotation]);

  if (isLoading) {
    return (
      <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Text style={styles.breadcrumb}>PROFIL / LYKKEHJUL</Text>
          <Text style={styles.h1}>Lykkehjul</Text>
          <View style={styles.loading}>
            <ActivityIndicator color={GOLD} />
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / LYKKEHJUL</Text>
        <Text style={styles.h1}>Lykkehjul</Text>
        <Text style={styles.subtitle}>Hver uge trækker vi en heldig vinder blandt alle medlemmer. Du er automatisk med!</Text>

        {!isMember ? (
          <View style={styles.lockedCard}>
            <View style={styles.lockedIcon}>
              <IconLock size={24} color={GOLD} />
            </View>
            <Text style={styles.lockedTitle}>Kun for medlemmer</Text>
            <Text style={styles.lockedText}>Bliv medlem af PL Showet, så er du automatisk med i den ugentlige lodtrækning om fede præmier.</Text>
            <Pressable style={styles.cta} onPress={() => router.push("/member" as any)}>
              <Text style={styles.ctaText}>Bliv medlem</Text>
            </Pressable>
          </View>
        ) : phase === "none" ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Der er ingen aktiv lodtrækning lige nu — hold øje, en ny er på vej!</Text>
          </View>
        ) : (
          <View style={styles.drawCard}>
            {prize?.image && <Image source={{ uri: prize.image }} style={styles.prizeImage} resizeMode="cover" />}
            <View style={styles.prizeBody}>
              <Text style={styles.prizeEyebrow}>UGENS PRÆMIE</Text>
              <Text style={styles.prizeTitle}>{prize?.title}</Text>
              {!!prize?.description && <Text style={styles.prizeDesc}>{prize.description}</Text>}

              {/* State 1 — countdown */}
              {phase === "countdown" && prize && (
                <View style={styles.stateBlock}>
                  <View style={styles.metaRow}>
                    <View style={styles.metaChip}>
                      <IconClockHour3 size={15} color={GOLD} />
                      <Text style={styles.metaText}>{drawTimeLabel(prize.draw_time)}</Text>
                    </View>
                    <View style={styles.metaChip}>
                      <IconUsers size={15} color={GOLD} />
                      <Text style={styles.metaText}>{participantCount} med</Text>
                    </View>
                  </View>
                  <Countdown target={new Date(prize.draw_time).getTime()} />
                  <View style={styles.enteredPill}>
                    <Text style={styles.enteredText}>✓ Du er automatisk med i trækningen</Text>
                  </View>
                </View>
              )}

              {/* State 2 — drawing */}
              {phase === "drawing" && (
                <View style={styles.stateBlock}>
                  <View style={styles.wheelWrap}>
                    <View style={styles.pointerWrap}>
                      <View style={styles.pointer} />
                      <View style={styles.pointerCap} />
                    </View>
                    <View style={styles.wheelShadow}>
                      <DecorWheel size={wheelSize} rotation={rotation} />
                    </View>
                    <View style={[styles.logoHub, { top: 0, width: wheelSize, height: wheelSize }]} pointerEvents="none">
                      <Image source={{ uri: "/images/pllogo.png" }} style={styles.logoImg} resizeMode="contain" />
                    </View>
                  </View>
                  <Text style={styles.drawingText}>Trækningen er i gang…</Text>
                </View>
              )}

              {/* State 3 — result */}
              {phase === "result" && (
                <View style={styles.resultBlock}>
                  <ConfettiBurst />
                  <View style={styles.resultIcon}>
                    <IconTrophyFilled size={34} color={GOLD} />
                  </View>
                  <Text style={styles.resultEyebrow}>UGENS VINDER</Text>
                  <Text style={styles.resultName}>{maskName(winner)}</Text>
                  <Text style={styles.resultSub}>Tillykke! 🎉 Vinderen kontaktes direkte.</Text>
                </View>
              )}
            </View>
          </View>
        )}

        <HallOfFame entries={history} />
      </View>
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

  loading: { paddingVertical: 60, alignItems: "center" },
  emptyState: { backgroundColor: PANEL, borderRadius: 16, borderWidth: 1, borderColor: BORDER, padding: 28, alignItems: "center" },
  emptyText: { fontFamily: "Lato", fontSize: 14, color: GRAY, textAlign: "center" },

  drawCard: { backgroundColor: PANEL, borderRadius: 20, borderWidth: 1, borderColor: BORDER, overflow: "hidden" },
  prizeImage: { width: "100%", height: 190 },
  prizeBody: { padding: 26, alignItems: "center" },
  prizeEyebrow: { fontFamily: "LatoBold", fontSize: 11, letterSpacing: 1.6, color: GOLD, marginBottom: 8 },
  prizeTitle: { fontFamily: "GoboldBold", fontSize: 26, color: CLOUD, textAlign: "center", marginBottom: 8 },
  prizeDesc: { fontFamily: "Lato", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 21, maxWidth: 460 },

  stateBlock: { alignItems: "center", gap: 18, marginTop: 22, width: "100%" },

  metaRow: { flexDirection: "row", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  metaChip: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "rgba(0,0,0,0.3)", borderWidth: 1, borderColor: BORDER, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14 },
  metaText: { fontFamily: "LatoBold", fontSize: 12.5, color: CLOUD },

  countRow: { flexDirection: "row", gap: 12 },
  countCell: { backgroundColor: DARK, borderRadius: 14, borderWidth: 1, borderColor: "rgba(242,201,76,0.25)", paddingVertical: 14, paddingHorizontal: 18, alignItems: "center", minWidth: 74 },
  countNum: { fontFamily: "GoboldBold", fontSize: 30, color: GOLD },
  countLabel: { fontFamily: "LatoBold", fontSize: 10, letterSpacing: 1.2, color: GRAY, marginTop: 2 },

  enteredPill: { backgroundColor: "rgba(74,222,128,0.12)", borderWidth: 1, borderColor: "rgba(74,222,128,0.3)", borderRadius: 999, paddingVertical: 9, paddingHorizontal: 18 },
  enteredText: { fontFamily: "LatoBold", fontSize: 13, color: GREEN },

  wheelWrap: { alignItems: "center", justifyContent: "center", alignSelf: "center" },
  wheelShadow: { _web: { filter: "drop-shadow(0 16px 30px rgba(0,0,0,0.5))" as any } },
  pointerWrap: { position: "absolute", top: -6, zIndex: 6, alignItems: "center", _web: { filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.5))" as any } },
  pointer: { width: 0, height: 0, borderLeftWidth: 12, borderRightWidth: 12, borderTopWidth: 24, borderLeftColor: "transparent", borderRightColor: "transparent", borderTopColor: GOLD },
  pointerCap: { position: "absolute", top: -8, width: 13, height: 13, borderRadius: 7, backgroundColor: GOLD_LT, borderWidth: 2, borderColor: GOLD_DK },
  logoHub: { position: "absolute", left: 0, zIndex: 5, alignItems: "center", justifyContent: "center" },
  logoImg: { width: 44, height: 44, _web: { filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.6))" as any } },
  drawingText: { fontFamily: "GoboldBold", fontSize: 16, letterSpacing: 0.5, color: CLOUD },

  resultBlock: { alignItems: "center", gap: 10, marginTop: 22, paddingVertical: 8 },
  resultIcon: { width: 68, height: 68, borderRadius: 20, backgroundColor: "rgba(242,201,76,0.14)", alignItems: "center", justifyContent: "center", marginBottom: 4 },
  resultEyebrow: { fontFamily: "LatoBold", fontSize: 11, letterSpacing: 1.6, color: GOLD },
  resultName: { fontFamily: "GoboldBold", fontSize: 30, color: CLOUD, textAlign: "center" },
  resultSub: { fontFamily: "Lato", fontSize: 13.5, color: GRAY, textAlign: "center" },
  confetti: { position: "absolute", top: 10, left: "50%", width: 0, height: 0, zIndex: 30 },

  lockedCard: { backgroundColor: PANEL, borderRadius: 18, borderWidth: 1, borderColor: BORDER, padding: 32, alignItems: "center", gap: 12 },
  lockedIcon: { width: 56, height: 56, borderRadius: 14, backgroundColor: "rgba(242,201,76,0.12)", alignItems: "center", justifyContent: "center" },
  lockedTitle: { fontFamily: "GoboldBold", fontSize: 22, color: CLOUD },
  lockedText: { fontFamily: "Lato", fontSize: 14, color: GRAY, textAlign: "center", lineHeight: 21, maxWidth: 380 },
  cta: { marginTop: 8, backgroundColor: GOLD, borderRadius: 12, paddingVertical: 13, paddingHorizontal: 30, _web: { cursor: "pointer" as any } },
  ctaText: { fontFamily: "GoboldBold", fontSize: 15, letterSpacing: 0.5, color: DARK },

  hof: { marginTop: 34 },
  hofTitle: { fontFamily: "LatoBold", fontSize: 12, letterSpacing: 1.5, color: GOLD, marginBottom: 14 },
  hofList: { gap: 10 },
  hofRow: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: PANEL, borderRadius: 14, borderWidth: 1, borderColor: BORDER, paddingVertical: 12, paddingHorizontal: 16 },
  hofMedal: { width: 34, height: 34, borderRadius: 9, backgroundColor: "rgba(242,201,76,0.12)", alignItems: "center", justifyContent: "center" },
  hofText: { flex: 1, minWidth: 0 },
  hofName: { fontFamily: "GoboldBold", fontSize: 15, color: CLOUD },
  hofPrize: { fontFamily: "Lato", fontSize: 12.5, color: GRAY },
  hofDate: { fontFamily: "Lato", fontSize: 11.5, color: GRAY },
});
