import { MatchPredictionStats, useRoundPredictionStats } from "@/api/fixtures";
import { FixturesMatch } from "@/types/Fixtures";
import { useIsMember } from "@/utils/useUserProfile";
import { useSubscribe } from "@/services/subscription/useSubscribe";

import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Text } from "../text/Text";

interface MatchStatsProps {
  match: FixturesMatch;
}

/** Whole numbers that always add to 100, so the three shares never read as 99%. */
const toPercentages = (values: number[], total: number): number[] => {
  if (total <= 0) return values.map(() => 0);

  const exact = values.map((v) => (v / total) * 100);
  const rounded = exact.map(Math.floor);
  let remainder = 100 - rounded.reduce((a, b) => a + b, 0);

  // Hand the leftover points to whichever shares lost the most to rounding.
  const order = exact.map((v, i) => ({ i, frac: v - Math.floor(v) })).sort((a, b) => b.frac - a.frac);

  for (const { i } of order) {
    if (remainder <= 0) break;
    rounded[i] += 1;
    remainder -= 1;
  }

  return rounded;
};

const Bar = ({ label, percentage }: { label: string; percentage: number }) => (
  <View style={styles.barRow}>
    <Text style={styles.barLabel}>{label}</Text>
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${percentage}%` }]} />
    </View>
    <Text style={styles.barValue}>{percentage}%</Text>
  </View>
);

/**
 * Crowd predictions under a match: the home/draw/away split and the most-picked
 * scoreline.
 *
 * Members only. Free users get a lock they can tap to reach the membership
 * flow — and the request is never made for them, because the server would
 * refuse it anyway (get_round_prediction_stats).
 *
 * Visible at all times, including before kick-off (client decision, Aug 2026).
 * The trade-off was raised and accepted: a member can see the popular pick while
 * their own guess is still editable. Only counts are exposed — never who guessed
 * what — so individual predictions stay protected by RLS as before.
 */
export const MatchStats = ({ match }: MatchStatsProps) => {
  const isMember = useIsMember();
  const subscribe = useSubscribe();

  /* Asks for the whole round, not this one match. Every card on the screen
     shares the query key, so React Query collapses ten identical requests into
     one — see useRoundPredictionStats. The round is read off the match itself,
     so nothing above needs to pass it down. */
  const { data: byMatch } = useRoundPredictionStats({
    seasonId: match.season_id,
    roundNumber: match.round_number,
    enabled: isMember,
  });

  const stats = byMatch?.[match.id] ?? null;

  if (!isMember) {
    return <MatchStatsLocked onPress={() => subscribe({ source: "fixtures_match_stats" })} />;
  }

  /* Nobody has predicted this match yet. Now that the stats are meant to be
     visible at all times, rendering nothing reads as a broken feature — say so
     instead. Bars of 0% would be worse: they imply real votes. */
  if (!stats || stats.total === 0) {
    return <Text style={styles.empty}>Ingen bud på denne kamp endnu</Text>;
  }

  return <MatchStatsView stats={stats} />;
};

/** The paywalled state. Split out so it can be rendered on its own. */
export const MatchStatsLocked = ({ onPress }: { onPress: () => void }) => (
  <Pressable style={styles.locked} onPress={onPress}>
    <Icon name="Lock" size="xs" color="tertiary" />
    <Text style={styles.lockedText}>Bliv medlem for at tilgå stats</Text>
  </Pressable>
);

/**
 * Presentation only — takes the numbers, renders the bars.
 *
 * Separated from the data fetching above so the layout can be rendered from
 * fixed values (in a preview, or a test) without a database, a signed-in user,
 * or a match that happens to have kicked off.
 */
export const MatchStatsView = ({ stats }: { stats: MatchPredictionStats }) => {
  const [homePct, drawPct, awayPct] = toPercentages([stats.homeWins, stats.draws, stats.awayWins], stats.total);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>{stats.total} har gættet</Text>

      <Bar label="1" percentage={homePct} />
      <Bar label="X" percentage={drawPct} />
      <Bar label="2" percentage={awayPct} />

      {!!stats.top && (
        <Text style={styles.popular}>
          Mest populære resultat: {stats.top.home}-{stats.top.away}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.spacing.core["25"],
    paddingTop: theme.spacing.core["50"],
  },
  heading: {
    fontSize: theme.font.size[2],
    color: theme.color.foreground.tertiary,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core["50"],
  },
  barLabel: {
    width: 14,
    fontSize: theme.font.size[2],
    color: theme.color.foreground.tertiary,
  },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  barFill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: theme.color.foreground.secondary,
  },
  barValue: {
    width: 34,
    fontSize: theme.font.size[2],
    color: theme.color.foreground.tertiary,
    textAlign: "right",
  },
  popular: {
    fontSize: theme.font.size[2],
    color: theme.color.foreground.tertiary,
    paddingTop: theme.spacing.core["25"],
  },
  locked: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core["50"],
    paddingTop: theme.spacing.core["50"],
    _web: { cursor: "pointer" as never },
  },
  empty: {
    fontSize: theme.font.size[2],
    color: theme.color.foreground.tertiary,
    paddingTop: theme.spacing.core["50"],
  },
  lockedText: {
    fontSize: theme.font.size[2],
    color: theme.color.foreground.tertiary,
  },
}));
