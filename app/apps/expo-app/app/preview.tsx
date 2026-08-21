/**
 * Design preview for the Fixtures changes — shareable with the client.
 *
 *     /preview?preview=1
 *
 * Why it exists: the gold frame and the match stats only appear once a match has
 * kicked off, so between rounds there is nowhere in the real app to look at them.
 * This renders the same components against fixed numbers.
 *
 * The `?preview=1` gate keeps it out of the way — without it the page says
 * nothing, so it cannot be stumbled into from a stray link or a crawler.
 *
 * What is REAL here (this is what ships):
 *   • the gold frame, taken from Fixture's own styles
 *   • the Match of the Week label
 *   • MatchStatsView and MatchStatsLocked, the shipped components
 *
 * What is NOT real: the team rows inside the cards are a simplified stand-in for
 * the live fixture card, which needs match data to render. They are here to give
 * the frame something to sit around.
 *
 * Safe to delete once the season is under way and these states can be seen for
 * real. Nothing links to it.
 */
// eslint-disable-next-line no-restricted-imports -- standalone preview page, RN primitives directly.
import { ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useLocalSearchParams } from "expo-router";
import Head from "expo-router/head";
import { styles as fixtureStyles } from "@/components/fixtures/Fixture";
import { MatchStats, MatchStatsLocked, MatchStatsView } from "@/components/fixtures/MatchStats";
import { FixturesMatch } from "@/types/Fixtures";
import { Label } from "@/components/Label";
import { ClubBox } from "@/components/ClubBox";

/* Includes Hull, which has no badge file — the case the boxes exist for. */
const FAN_BADGES = [
  { code: "ARS", name: "Arsenal" },
  { code: "LIV", name: "Liverpool" },
  { code: "MUN", name: "Manchester United" },
  { code: "TOT", name: "Tottenham Hotspur" },
  { code: "HUL", name: "Hull City" },
];

/* Enough of a match for MatchStats to ask for a round. Signed out, the panel
   shows the membership prompt — which is exactly the free-user path. */
const DEMO_MATCH = { id: "demo", season_id: "demo-season", round_number: 1 } as unknown as FixturesMatch;

const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const PANEL = "#1C1625";
const BORDER = "rgba(255,255,255,0.08)";

interface DemoCardProps {
  home: string;
  away: string;
  homeGuess: number;
  awayGuess: number;
  result: string;
  exact: boolean;
}

const DemoCard = ({ home, away, homeGuess, awayGuess, result, exact }: DemoCardProps) => (
  <View style={[fixtureStyles.row(false), local.card, exact && fixtureStyles.exactScore(false)]}>
    <View style={local.side}>
      <Text style={local.team} numberOfLines={1}>
        {home}
      </Text>
      <Text style={local.guess}>{homeGuess}</Text>
    </View>

    <View style={local.middle}>
      <Text style={local.resultLabel}>SLUTRESULTAT</Text>
      <Text style={local.result}>{result}</Text>
    </View>

    <View style={[local.side, local.sideRight]}>
      <Text style={local.guess}>{awayGuess}</Text>
      <Text style={[local.team, local.teamRight]} numberOfLines={1}>
        {away}
      </Text>
    </View>
  </View>
);

const Section = ({ n, title, note, children }: { n: number; title: string; note?: string; children: React.ReactNode }) => (
  <View style={local.section}>
    <Text style={local.sectionTitle}>
      {n}. {title}
    </Text>
    {!!note && <Text style={local.note}>{note}</Text>}
    {children}
  </View>
);

export default function Preview() {
  const { preview } = useLocalSearchParams<{ preview?: string }>();

  if (preview !== "1") {
    return (
      <View style={local.gate}>
        <Text style={local.gateText}>Siden er ikke tilgængelig.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={local.page} contentContainerStyle={local.content}>
      <Head>
        <title>PL Showet — preview</title>
        {/* A shared design preview has no business in search results. */}
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      <Text style={local.eyebrow}>FIXTURES · DESIGN PREVIEW</Text>
      <Text style={local.h1}>Sådan kommer det til at se ud</Text>
      <Text style={local.intro}>
        Kampene i runde 1 er ikke spillet endnu, så disse tilstande findes ikke i appen lige nu. Tallene herunder er eksempler — selve designet
        er det, der kommer.
      </Text>

      <Section n={1} title="Gyldig ramme om helt korrekt resultat" note="Kun når både hjemme- og udebane-scoren er rigtig (9 point).">
        <DemoCard home="Arsenal" away="Chelsea" homeGuess={2} awayGuess={1} result="2 - 1" exact />
      </Section>

      <Section n={2} title="Ingen ramme — rigtig vinder, forkert resultat" note="Giver point (3), men ikke den gyldne ramme.">
        <DemoCard home="Liverpool" away="Everton" homeGuess={3} awayGuess={0} result="2 - 0" exact={false} />
      </Section>

      <Section n={3} title="Match of the Week">
        <View style={local.labelRow}>
          <Label variant="motw" />
        </View>
      </Section>

      <Section n={4} title="Stats foldes ud med pilen" note="Lukket som standard — klik på pilen for at folde ud.">
        <View style={local.statsWrap}>
          <MatchStats match={DEMO_MATCH} />
        </View>
      </Section>

      <Section n={5} title="Stats under kampen — medlem" note="Sådan ser det ud, når pilen er foldet ud.">
        <View style={local.statsWrap}>
          <MatchStatsView stats={{ total: 147, homeWins: 91, draws: 28, awayWins: 28, top: { home: 2, away: 1, count: 39 } }} />
        </View>
      </Section>

      <Section n={6} title="Stats — gratis bruger" note="Klik åbner medlemskab.">
        <View style={local.statsWrap}>
          <MatchStatsLocked onPress={() => {}} />
        </View>
      </Section>

      <Section
        n={7}
        title="Favorithold på profilen"
        note="Holdboksen fra holdvælgeren i stedet for et klublogo. Farverne hentes fra backend, så et farveskift slår igennem her."
      >
        <View style={local.badgeRow}>
          {FAN_BADGES.map(({ code, name }) => (
            <View key={code} style={local.fanBadge}>
              <ClubBox code={code} size={24} />
              <Text style={local.fanText}>{name}-fan siden 2019</Text>
            </View>
          ))}
        </View>
      </Section>

      <Text style={local.footer}>
        Ramme, label og stats er de rigtige komponenter. Holdrækkerne i kortene er forenklede — det rigtige kampkort kræver kampdata.
      </Text>
    </ScrollView>
  );
}

const local = StyleSheet.create({
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  fanBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(242,201,76,0.10)",
    borderWidth: 1,
    borderColor: "rgba(242,201,76,0.28)",
    borderRadius: 999,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 14,
  },
  fanText: { fontFamily: "InterSemiBold", fontSize: 12.5, letterSpacing: 0.3, color: GOLD },
  page: { flex: 1, backgroundColor: "#0E0A16" },
  content: { padding: 24, paddingBottom: 64, maxWidth: 640, width: "100%", _web: { marginHorizontal: "auto" as never } },

  gate: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0E0A16" },
  gateText: { fontFamily: "Inter", fontSize: 14, color: GRAY },

  eyebrow: { fontFamily: "InterBold", fontSize: 10, letterSpacing: 1.6, color: GOLD, marginBottom: 8 },
  h1: { fontFamily: "Anton", fontSize: 26, color: CLOUD, marginBottom: 10 },
  intro: { fontFamily: "Inter", fontSize: 13, lineHeight: 20, color: GRAY, marginBottom: 8 },

  section: { marginTop: 30, gap: 8 },
  sectionTitle: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD },
  note: { fontFamily: "Inter", fontSize: 12, lineHeight: 18, color: GRAY },

  card: {
    backgroundColor: PANEL,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "space-between",
  },
  side: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  sideRight: { justifyContent: "flex-end" },
  team: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD, flexShrink: 1 },
  teamRight: { textAlign: "right" },
  guess: { fontFamily: "Anton", fontSize: 18, color: GOLD },
  middle: { alignItems: "center", paddingHorizontal: 12 },
  resultLabel: { fontFamily: "InterBold", fontSize: 8, letterSpacing: 1, color: GRAY },
  result: { fontFamily: "Anton", fontSize: 15, color: CLOUD },

  labelRow: { flexDirection: "row" },
  statsWrap: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 12, padding: 14 },

  footer: { fontFamily: "Inter", fontSize: 11, lineHeight: 17, color: GRAY, marginTop: 36 },
});
