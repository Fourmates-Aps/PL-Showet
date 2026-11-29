// eslint-disable-next-line no-restricted-imports -- mirrors the web page, which styles RN primitives directly.
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconBallFootball, IconChartBar, IconTrophy } from "@tabler/icons-react-native";
import { PageHero, PageShell } from "@/components/landing/PageShell";
import { usePublicNextRound } from "@/api/fixtures";
import { Background } from "@/components/fixtures/Background";
import { Time } from "@/components/fixtures/Time";
import { getWeekdayTitle } from "@/components/fixtures/getWeekdayTitle";
import { resolveClubCode } from "@/types/club";
import { getClub } from "@/utils/getClub";
import { FixturesMatch } from "@/types/Fixtures";
import { antonLineBox } from "@/utils/antonLineBox";

/**
 * Native twin of `oplev-fixtures.web.tsx`.
 *
 * The web file was already platform-neutral — the club gradients (`Background`)
 * and the kick-off pill (`Time`) are the app's own native components, and there
 * are no root-relative images or CSS gradients. This is the same page with the
 * `_web` layout blocks dropped, since they can never apply here.
 */

const goToAuth = () => router.push("/auth");

type Matchday = [string, FixturesMatch[]];

// Group matches into matchday sections by calendar day. `matches` already
// arrives ordered by `starts_at`, so the sections come out chronological.
const groupByMatchday = (matches: FixturesMatch[]): Matchday[] => {
  const groups: Record<string, FixturesMatch[]> = {};
  const order: string[] = [];
  for (const match of matches) {
    const slot = new Date(match.starts_at).toDateString();
    if (!groups[slot]) {
      groups[slot] = [];
      order.push(slot);
    }
    groups[slot].push(match);
  }
  return order.map((slot) => [slot, groups[slot]]);
};

const TeamHalf = ({ code, isHome }: { code: string; isHome: boolean }) => {
  const displayCode = resolveClubCode(code);
  const color = getClub(displayCode).colors.foreground;
  return (
    <Background shortName={displayCode} isHome={isHome}>
      <Text style={[styles.code, { color }]} numberOfLines={1}>
        {displayCode}
      </Text>
    </Background>
  );
};

const MatchBar = ({ match }: { match: FixturesMatch }) => (
  <Pressable style={styles.bar} onPress={goToAuth}>
    <TeamHalf code={match.home} isHome />
    <TeamHalf code={match.away} isHome={false} />
    <Time timestamp={match.starts_at} />
  </Pressable>
);

const SkeletonBar = () => <View style={[styles.bar, styles.skeletonBar]} />;

const STEPS = [
  {
    Icon: IconBallFootball,
    title: "Gæt resultaterne",
    desc: "Sæt dit bud på alle rundens kampe, inden dommeren fløjter op.",
  },
  {
    Icon: IconTrophy,
    title: "Få point",
    desc: "Jo tættere du rammer det rigtige resultat, jo flere point scorer du.",
  },
  {
    Icon: IconChartBar,
    title: "Dyst mod andre",
    desc: "Klatr op ad leaderboardet og vind fede præmier hver uge.",
  },
];

const NextRound = () => {
  const { round, matches, isLoading } = usePublicNextRound();
  const hasData = isLoading || matches.length > 0;
  if (!hasData) return null;

  const matchdays = groupByMatchday(matches);

  return (
    <View style={styles.section}>
      <View style={styles.roundCard}>
        <Text style={styles.roundLabel}>{round ? `Runde ${round.number}` : "NÆSTE RUNDE"}</Text>
        {isLoading
          ? [0, 1, 2].map((i) => <SkeletonBar key={`skeleton-${i}`} />)
          : matchdays.map(([slot, dayMatches]) => (
              <View key={slot} style={styles.matchdayGroup}>
                <Text style={styles.matchdayTitle}>{getWeekdayTitle(new Date(slot), dayMatches.length)}</Text>
                {dayMatches.map((match) => (
                  <MatchBar key={match.id} match={match} />
                ))}
              </View>
            ))}
      </View>
    </View>
  );
};

const HowItWorks = () => {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <View style={styles.section}>
      <View style={styles.stepsInner}>
        <Text style={styles.stepsKicker}>SÅDAN VIRKER DET</Text>
        <Text style={[styles.stepsHeading, isDesktop && styles.stepsHeadingDesktop]}>SPIL MED PÅ 3 TRIN</Text>
        <View style={[styles.steps, isDesktop && styles.stepsDesktop]}>
          {STEPS.map((s, i) => (
            <View key={s.title} style={[styles.step, isDesktop && styles.stepDesktop]}>
              <View style={styles.stepIcon}>
                <s.Icon size={26} color="#D0AE55" />
              </View>
              <Text style={styles.stepNumber}>{`0${i + 1}`}</Text>
              <Text style={styles.stepTitle}>{s.title}</Text>
              <Text style={styles.stepDesc}>{s.desc}</Text>
            </View>
          ))}
        </View>
        <Pressable style={styles.cta} onPress={goToAuth}>
          <Text style={styles.ctaText}>SPIL FIXTURES</Text>
        </Pressable>
      </View>
    </View>
  );
};

export default function OplevFixturesPage() {
  return (
    <PageShell
      metaTitle="Fixtures Gættespil — PL Showet"
      metaDescription="Gæt de rigtige Premier League-resultater, dyst mod andre fans og vind præmier hver uge med PL Showet."
    >
      {/* IAP disabled, same as om-pl-showet: without `hideCta` this hero shows
          PageHero's default "BLIV MEDLEM" button. Not reported, but it is the
          same dead button on the same shared hero. */}
      <PageHero
        eyebrow="SPIL MED"
        title={"FIXTURES\nGÆTTESPIL"}
        subtitle="Gæt de rigtige resultater, dyst mod andre fans og vind fede præmier hver uge."
        hideCta
      />
      <NextRound />
      <HowItWorks />
    </PageShell>
  );
}

const styles = StyleSheet.create({
  section: {
    backgroundColor: "#0D0013",
    paddingVertical: 64,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.05)",
  },

  // ── Next round card ────────────────────────────────────────────────────────
  roundCard: {
    backgroundColor: "#130019",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    padding: 20,
  },
  roundLabel: {
    fontFamily: "InterSemiBold",
    fontSize: 13,
    color: "rgba(250,249,251,0.6)",
    textAlign: "center",
    letterSpacing: 0.5,
    marginBottom: 20,
  },
  matchdayGroup: {
    marginBottom: 12,
  },
  matchdayTitle: {
    fontFamily: "Anton",
    fontSize: 14,
    color: "#FAF9FB",
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginTop: 8,
    marginBottom: 12,
  },
  bar: {
    flexDirection: "row",
    height: 50,
    width: "100%",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 8,
    position: "relative",
  },
  code: {
    fontFamily: "Anton",
    fontSize: 22,
    paddingHorizontal: 16,
    letterSpacing: 0.5,
  },
  skeletonBar: {
    backgroundColor: "rgba(255,255,255,0.06)",
  },

  // ── How it works ───────────────────────────────────────────────────────────
  stepsInner: {
    alignItems: "center",
    /* The web file adds this gutter inside its centred column, and unistyles
       `_web` blocks are not breakpoint-scoped — so it applies at phone width too.
       Native has no centred column, so the gutter has to be stated explicitly or
       the content sits closer to the screen edge than it does on the site. */
    paddingHorizontal: 16,
  },
  stepsKicker: {
    fontFamily: "InterBold",
    fontSize: 11,
    color: "#D0AE55",
    letterSpacing: 2,
    textAlign: "center",
    marginBottom: 14,
  },
  stepsHeading: {
    fontFamily: "Anton",
    fontSize: 30,
    color: "#FAF9FB",
    lineHeight: 38,
    textAlign: "center",
    ...antonLineBox(30, 38, 40),
  },
  stepsHeadingDesktop: {
    fontSize: 40,
    lineHeight: 48,
  },
  steps: {
    flexDirection: "column",
    gap: 16,
    width: "100%",
    marginBottom: 40,
  },
  stepsDesktop: {
    flexDirection: "row",
    gap: 20,
  },
  step: {
    backgroundColor: "#130019",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.07)",
    borderRadius: 8,
    padding: 26,
  },
  stepDesktop: {
    flex: 1,
  },
  stepIcon: {
    marginBottom: 16,
  },
  stepNumber: {
    fontFamily: "Anton",
    fontSize: 13,
    color: "rgba(223,181,12,0.6)",
    letterSpacing: 1,
    marginBottom: 8,
  },
  stepTitle: {
    fontFamily: "Anton",
    fontSize: 20,
    color: "#FAF9FB",
    marginBottom: 10,
  },
  stepDesc: {
    fontFamily: "Inter",
    fontSize: 14,
    color: "rgba(250,249,251,0.55)",
    lineHeight: 23,
  },
  cta: {
    backgroundColor: "#D0AE55",
    borderRadius: 3,
    paddingVertical: 14,
    paddingHorizontal: 28,
  },
  ctaText: {
    fontFamily: "InterBold",
    fontSize: 12,
    color: "#0D0013",
    letterSpacing: 1,
  },
});
