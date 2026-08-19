import { MatchPredictionStats, useMatchPredictionStats } from "@/api/fixtures";
import { FixturesMatch } from "@/types/Fixtures";
import { didMatchStart } from "@/utils/didMatchStart";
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
 * refuse it anyway (get_match_prediction_stats).
 *
 * Hidden entirely before kick-off: the server will not answer for a match that
 * has not started, so that people cannot copy the popular answer before the
 * deadline.
 */
export const MatchStats = ({ match }: MatchStatsProps) => {
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const hasStarted = didMatchStart(match);

  const { data: stats } = useMatchPredictionStats({
    matchId: match.id,
    enabled: hasStarted && isMember,
  });

  if (!hasStarted) return null;

  if (!isMember) {
    return <MatchStatsLocked onPress={() => subscribe({ source: "fixtures_match_stats" })} />;
  }

  // No predictions yet is not worth a row of zeroes.
  if (!stats || stats.total === 0) return null;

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
  lockedText: {
    fontSize: theme.font.size[2],
    color: theme.color.foreground.tertiary,
  },
}));
