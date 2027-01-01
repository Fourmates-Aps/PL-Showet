// eslint-disable-next-line no-restricted-imports -- mirrors the web Regler screen, which styles RN primitives directly.
import { ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconAlertSquareRounded, IconTrophy } from "@tabler/icons-react-native";
import { isIOS } from "@/utils/isIOS";

/**
 * Native twin of `fixtures/rules.web.tsx` — the scoring rules.
 *
 * Same copy, same cards, same order. The one addition is the Apple disclaimer:
 * App Store review requires a sweepstakes to state that Apple is not involved,
 * so it shows on iOS only. It carried over from the screen this replaces, and is
 * styled as one of the page's own note cards rather than the app's purple
 * Message, which would read as a foreign element here.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";
const GREEN = "#4ADE80";

// The three scoring components, and worked examples for the bet "Man City 3–1".
const POINT_RULES = [
  { label: "Korrekt resultat", points: 5, hint: "Rigtige tal i begge ender" },
  { label: "Korrekt udfald", points: 3, hint: "Rigtige vinder / uafgjort" },
  { label: "Korrekt margin", points: 1, hint: "Rigtig målforskel" },
];

const EXAMPLES: { score: string; parts: { label: string; points: number }[]; total: number }[] = [
  {
    score: "3–1",
    parts: [
      { label: "Korrekt resultat", points: 5 },
      { label: "Korrekt udfald", points: 3 },
      { label: "Korrekt margin", points: 1 },
    ],
    total: 9,
  },
  {
    score: "2–0",
    parts: [
      { label: "Korrekt udfald", points: 3 },
      { label: "Korrekt margin", points: 1 },
    ],
    total: 4,
  },
  {
    score: "3–0",
    parts: [{ label: "Korrekt udfald", points: 3 }],
    total: 3,
  },
  { score: "2–2", parts: [], total: 0 },
];

const TIEBREAKERS = ["Højeste andel korrekte resultater", "Højeste andel korrekte 1-X-2", "Flest point i seneste runde"];

export default function FixturesRules() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.breadcrumb}>PROFIL / FIXTURES / REGLER</Text>
        <Text style={styles.h1}>Regler</Text>
        <Text style={styles.subtitle}>Sådan samler du point i Fixtures!</Text>

        {/* Point components */}
        <Text style={styles.sectionTitle}>Sådan gives der point</Text>
        <View style={styles.pointRow}>
          {POINT_RULES.map((r) => (
            <View key={r.label} style={styles.pointCard}>
              <Text style={styles.pointValue}>+{r.points}</Text>
              <Text style={styles.pointLabel}>{r.label}</Text>
              <Text style={styles.pointHint}>{r.hint}</Text>
            </View>
          ))}
        </View>

        {/* Worked example */}
        <View style={styles.exampleWrap}>
          <View style={styles.exampleBet}>
            <Text style={styles.exampleBetLabel}>DIT BUD</Text>
            <Text style={styles.exampleBetScore}>Man City 3–1 West Ham</Text>
          </View>

          <View style={[styles.exampleGrid, isDesktop && styles.exampleGridDesktop]}>
            {EXAMPLES.map((ex) => (
              <View key={ex.score} style={[styles.exampleCard, isDesktop && styles.exampleCardDesktop]}>
                <View style={styles.exampleHeader}>
                  <Text style={styles.exampleResult}>Ender {ex.score}</Text>
                  <Text style={[styles.exampleTotal, ex.total === 0 && styles.exampleTotalZero]}>{ex.total} point</Text>
                </View>
                {ex.parts.length > 0 ? (
                  ex.parts.map((p) => (
                    <View key={p.label} style={styles.exampleLine}>
                      <Text style={styles.exampleLineLabel}>{p.label}</Text>
                      <Text style={styles.exampleLinePoints}>+{p.points}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.exampleNone}>Ingen point</Text>
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Prizes note */}
        <View style={styles.noteCard}>
          <View style={styles.noteIcon}>
            <IconTrophy size={18} color={GOLD} />
          </View>
          <View style={styles.noteTextWrap}>
            <Text style={styles.noteTitle}>Præmier</Text>
            <Text style={styles.noteBody}>
              Vinderne findes efter hver halvsæson, hvor præmierne uddeles, spillet nulstilles & vi dyster på ny. Efterårssæsonen er derfor de første 19 runder, mens forårssæsonen er de sidste 19 runder.
            </Text>
          </View>
        </View>

        {/* Tiebreakers */}
        <Text style={styles.sectionTitle}>Ved pointlighed</Text>
        <Text style={styles.subtitle}>
          Ender to eller flere spillere på samme antal point, afgøres placeringen efter disse kriterier — i rækkefølge:
        </Text>
        <View style={styles.tieList}>
          {TIEBREAKERS.map((t, i) => (
            <View key={t} style={styles.tieRow}>
              <View style={styles.tieNum}>
                <Text style={styles.tieNumText}>{i + 1}</Text>
              </View>
              <Text style={styles.tieText}>{t}</Text>
            </View>
          ))}
        </View>

        {/* App Store requirement — iOS only, no web counterpart. */}
        {isIOS && (
          <View style={[styles.noteCard, styles.appleNote]}>
            <View style={styles.noteIcon}>
              <IconAlertSquareRounded size={18} color={GOLD} />
            </View>
            <View style={styles.noteTextWrap}>
              <Text style={styles.noteTitle}>Bemærk</Text>
              <Text style={styles.noteBody}>Apple Inc. er hverken sponsor, partner eller på anden måde involveret i denne konkurrence.</Text>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 24 },
  innerDesktop: { paddingHorizontal: 40, paddingTop: 28 },
  breadcrumb: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 10 },
  h1: { fontFamily: "Anton", fontSize: 32, color: CLOUD, marginBottom: 10 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 24, maxWidth: 620 },
  sectionTitle: { fontFamily: "Anton", fontSize: 18, color: CLOUD, marginTop: 12, marginBottom: 16 },

  // Point components
  pointRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 28 },
  pointCard: {
    flexGrow: 1,
    flexBasis: 160,
    minWidth: 150,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 18,
  },
  pointValue: { fontFamily: "Anton", fontSize: 28, color: GOLD, marginBottom: 6 },
  pointLabel: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, marginBottom: 3 },
  pointHint: { fontFamily: "Inter", fontSize: 12, color: GRAY },

  // Example
  exampleWrap: { marginBottom: 28 },
  exampleBet: {
    backgroundColor: "rgba(242,201,76,0.1)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.3)",
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  exampleBetLabel: { fontFamily: "InterSemiBold", fontSize: 10, letterSpacing: 1.5, color: GOLD, marginBottom: 4 },
  exampleBetScore: { fontFamily: "InterSemiBold", fontSize: 18, color: CLOUD },
  exampleGrid: { gap: 12 },
  // The web grid auto-fills 220px columns; the native equivalent is a wrapping
  // row whose cards grow from the same basis.
  exampleGridDesktop: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  exampleCard: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 14, padding: 16 },
  exampleCardDesktop: { flexGrow: 1, flexBasis: 220, minWidth: 220 },
  exampleHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  exampleResult: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD },
  exampleTotal: { fontFamily: "Anton", fontSize: 15, color: GREEN },
  exampleTotalZero: { color: GRAY },
  exampleLine: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 4 },
  exampleLineLabel: { fontFamily: "Inter", fontSize: 13, color: GRAY },
  exampleLinePoints: { fontFamily: "InterSemiBold", fontSize: 13, color: GOLD },
  exampleNone: { fontFamily: "Inter", fontSize: 13, color: GRAY, paddingVertical: 4 },

  // Note
  noteCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 18,
    marginBottom: 32,
  },
  appleNote: { marginTop: 28, marginBottom: 0 },
  noteIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  noteTextWrap: { flex: 1 },
  noteTitle: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, marginBottom: 2 },
  noteBody: { fontFamily: "Inter", fontSize: 13, color: GRAY, lineHeight: 20 },

  // Tiebreakers
  tieList: { gap: 10 },
  tieRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  tieNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(242,201,76,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  tieNumText: { fontFamily: "Anton", fontSize: 13, color: GOLD },
  tieText: { fontFamily: "Inter", fontSize: 14, color: CLOUD, flex: 1 },
});
