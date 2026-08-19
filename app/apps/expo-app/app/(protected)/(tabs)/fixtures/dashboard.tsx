// eslint-disable-next-line no-restricted-imports -- web fixtures screens use RN primitives directly.
import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { IconTrophy } from "@tabler/icons-react-native";
import { useFixturesActiveSeasonId, useFixturesDashboard, useFixturesLifetimeStats, useFixturesStats } from "@/api/fixtures";
import { useUserProfile, useUserProfileId } from "@/api/profile";
import { useRoundNumber } from "@/utils/useRoundNumber";
import { ClubName, clubs } from "@/types/club";

const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const Stat = ({ value, label, hint }: { value: string; label: string; hint?: string }) => (
  <View style={styles.stat}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
    {!!hint && <Text style={styles.statHint}>{hint}</Text>}
  </View>
);

/**
 * A trophy the user has actually won. Size carries the meaning: topping the
 * whole game is a bigger achievement than topping a league of friends, so the
 * overall trophy is drawn larger and in gold.
 */
const TrophyCase = ({ count, size, title, blurb }: { count: number; size: "big" | "small"; title: string; blurb: string }) => {
  const won = count > 0;

  return (
    <View style={[styles.trophy, won ? styles.trophyWon : styles.trophyEmpty]}>
      <View style={[styles.trophyIcon, size === "big" ? styles.trophyIconBig : styles.trophyIconSmall]}>
        <IconTrophy size={size === "big" ? 30 : 22} color={won ? GOLD : "rgba(250,249,251,0.22)"} />
      </View>
      <Text style={[styles.trophyCount, !won && styles.trophyCountEmpty]}>{count}</Text>
      <Text style={styles.trophyTitle}>{title}</Text>
      <Text style={styles.trophyBlurb}>{blurb}</Text>
    </View>
  );
};

export default function FixturesDashboard() {
  const userId = useUserProfileId();
  const { data: profile } = useUserProfile();
  const { data: seasonId } = useFixturesActiveSeasonId();
  const { data: roundNumber } = useRoundNumber();

  const { data: stats } = useFixturesStats({ userId, seasonId });
  const { data: lifetime } = useFixturesLifetimeStats(userId);
  const { data: dashboard } = useFixturesDashboard(seasonId);

  /* fixtures_stats holds one row per round; the newest one carries the season
     standings. Falls back to the latest row we have if the current round has
     not been scored yet. */
  const current = stats?.find((s) => s.round_number === roundNumber) ?? stats?.at(-1);

  const overallRank = current?.overall_rank;
  const clubLabel = dashboard?.fanOf ? clubs[dashboard.fanOf as ClubName]?.name : undefined;

  const pletskud = lifetime?.correct_results ?? 0;
  const outcomePct =
    lifetime?.submissions && lifetime.correct_outcomes != null
      ? `${Math.round((lifetime.correct_outcomes / lifetime.submissions) * 1000) / 10}%`
      : "—";

  return (
    <View style={styles.page}>
      <Text style={styles.eyebrow}>DASHBOARD</Text>
      <Text style={styles.h1}>Dine tal</Text>

      <View style={styles.grid}>
        <Stat value={overallRank ? `#${overallRank}` : "—"} label="Placering samlet" hint="Alle spillere" />
        <Stat
          value={dashboard?.fanRank ? `#${dashboard.fanRank}` : "—"}
          label={clubLabel ? `Placering blandt ${clubLabel}-fans` : "Placering blandt fans"}
          /* No club selected means there is no group to rank within — say so
             rather than showing a dash the user cannot act on. */
          hint={!profile?.fan_of ? "Vælg et favorithold i indstillinger" : dashboard?.fanTotal ? `Ud af ${dashboard.fanTotal}` : undefined}
        />
        <Stat value={`${pletskud}`} label="Pletskud" hint="Helt korrekte resultater" />
        <Stat value={outcomePct} label="Korrekt 1-X-2" hint="Rigtig vinder eller uafgjort" />
      </View>

      <Text style={styles.sectionTitle}>Pokalskab</Text>
      <View style={styles.trophies}>
        <TrophyCase count={dashboard?.overallRoundWins ?? 0} size="big" title="Rundevinder" blurb="Flest point i en runde i hele spillet" />
        <TrophyCase
          count={dashboard?.leagueRoundWins ?? 0}
          size="small"
          title="Venneliga-runder"
          blurb="Flest point i en runde i en af dine venneligaer"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 24, gap: 14 },
  eyebrow: { fontFamily: "InterBold", fontSize: 11, letterSpacing: 1.4, color: GOLD },
  h1: { fontFamily: "Anton", fontSize: 26, color: CLOUD, marginBottom: 6 },

  grid: {
    gap: 12,
    _web: { display: "grid" as never, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" as never, gap: 12 },
  },
  stat: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 18,
    gap: 4,
  },
  statValue: { fontFamily: "Anton", fontSize: 30, color: GOLD },
  statLabel: { fontFamily: "InterSemiBold", fontSize: 13, color: CLOUD },
  statHint: { fontFamily: "Inter", fontSize: 11.5, color: GRAY },

  sectionTitle: { fontFamily: "Anton", fontSize: 20, color: CLOUD, marginTop: 24 },
  trophies: {
    gap: 12,
    _web: { display: "grid" as never, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" as never, gap: 12 },
  },
  trophy: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
    gap: 4,
    alignItems: "flex-start",
  },
  trophyWon: { backgroundColor: PANEL, borderColor: "rgba(242,201,76,0.35)" },
  trophyEmpty: { backgroundColor: "rgba(255,255,255,0.02)", borderColor: BORDER },
  trophyIcon: { alignItems: "center", justifyContent: "center", borderRadius: 999, marginBottom: 6 },
  trophyIconBig: { width: 52, height: 52, backgroundColor: "rgba(242,201,76,0.12)" },
  trophyIconSmall: { width: 40, height: 40, backgroundColor: "rgba(255,255,255,0.05)" },
  trophyCount: { fontFamily: "Anton", fontSize: 26, color: GOLD },
  trophyCountEmpty: { color: "rgba(250,249,251,0.35)" },
  trophyTitle: { fontFamily: "InterSemiBold", fontSize: 13.5, color: CLOUD },
  trophyBlurb: { fontFamily: "Inter", fontSize: 11.5, lineHeight: 17, color: GRAY },
});
