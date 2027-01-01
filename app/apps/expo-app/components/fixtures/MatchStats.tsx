import { useState } from "react";
import { MatchPredictionStats, useRoundPredictionStats } from "@/api/fixtures";
import { FixturesMatch } from "@/types/Fixtures";
import { useIsMember } from "@/utils/useUserProfile";
import { useSubscribe } from "@/services/subscription/useSubscribe";
import { isWeb } from "@/utils/isIOS";

import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "../icon/Icon";
import { Text } from "../text/Text";
import { GOLD } from "@/components/fixtures/palette";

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
 * Collapsed behind an arrow (client decision, Aug 2026) — the round is ten
 * matches long and ten stacks of bars turned the play screen into a wall. Open
 * one when you are curious about that match.
 *
 * Members only. Free users get the same arrow, and opening it shows the
 * membership prompt rather than the numbers — the request is never made for
 * them, because the server would refuse it anyway.
 *
 * Nothing is fetched until the first card on the screen is opened. All ten cards
 * share one query for the whole round, so the first person to expand any of them
 * loads the data for all of them, in a single request.
 */
export const MatchStats = ({ match }: MatchStatsProps) => {
  const isMember = useIsMember();
  const subscribe = useSubscribe();
  const [isOpen, setIsOpen] = useState(false);

  const { data: byMatch } = useRoundPredictionStats({
    seasonId: match.season_id,
    roundNumber: match.round_number,
    enabled: isMember && isOpen,
  });

  const stats = byMatch?.[match.id] ?? null;

  return (
    <View>
      <Pressable
        style={styles.toggle}
        onPress={() => setIsOpen((open) => !open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        accessibilityLabel={isOpen ? "Skjul stats" : "Vis stats"}
      >
        <Text style={styles.toggleLabel}>Stats</Text>
        {/* One chevron, rotated — the icon set ships ChevronDown but not
            ChevronUp, and a rotation also animates better if that is ever added. */}
        <View style={isOpen && styles.chevronOpen}>
          <Icon name="ChevronDown" size="xs" color="primary" />
        </View>
      </Pressable>

      {isOpen && <MatchStatsBody isMember={isMember} stats={stats} onSubscribe={() => subscribe({ source: "fixtures_match_stats" })} />}
    </View>
  );
};

const MatchStatsBody = ({
  isMember,
  stats,
  onSubscribe,
}: {
  isMember: boolean;
  stats: MatchPredictionStats | null;
  onSubscribe: () => void;
}) => {
  if (!isMember) return <MatchStatsLocked onPress={onSubscribe} />;

  /* Nobody has predicted this match yet. Saying so beats rendering nothing after
     the user deliberately opened the panel, and beats bars of 0%, which would
     imply real votes. */
  if (!stats || stats.total === 0) {
    return <Text style={styles.empty}>Ingen bud på denne kamp endnu</Text>;
  }

  return <MatchStatsView stats={stats} />;
};

/** The paywalled state. Split out so it can be rendered on its own. */
export const MatchStatsLocked = ({ onPress }: { onPress: () => void }) => {
  /* Native only. In the app `onPress` resolves to `subscribe()`, which is the
     no-op in `useSubscribe.native.ts` since in-app purchase was removed — so
     this was a tappable "Bliv medlem" that did nothing at all. The app states
     what the stats are instead, and is not tappable.

     Branching here rather than adding a `MatchStats.native.tsx` twin: this file
     is shared with plshowet.dk, and duplicating the whole component — the body,
     the bars, the view — to change one label and one wrapper would be a lot of
     surface to keep in sync. The web branch below is byte-for-byte what it was,
     so the site renders and behaves exactly as before. */
  if (!isWeb) {
    return (
      <View style={styles.locked}>
        <Icon name="Lock" size="xs" color="primary" />
        <Text style={styles.lockedText}>Kun for medlemmer</Text>
      </View>
    );
  }

  return (
    <Pressable style={styles.locked} onPress={onPress}>
      <Icon name="Lock" size="xs" color="primary" />
      <Text style={styles.lockedText}>Bliv medlem for at tilgå stats</Text>
    </Pressable>
  );
};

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
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.core["25"],
    paddingTop: theme.spacing.core["50"],
    paddingBottom: theme.spacing.core["25"],
    _web: { cursor: "pointer" as never },
  },
  toggleLabel: {
    fontSize: theme.font.size[2],
    color: theme.color.foreground.primary,
  },
  chevronOpen: {
    transform: [{ rotate: "180deg" }],
  },
  container: {
    gap: theme.spacing.core["25"],
    paddingBottom: theme.spacing.core["50"],
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core["50"],
  },
  barLabel: {
    width: 14,
    fontSize: theme.font.size[2],
    color: theme.color.foreground.primary,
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
    backgroundColor: GOLD,
  },
  barValue: {
    width: 34,
    fontSize: theme.font.size[2],
    color: theme.color.foreground.primary,
    textAlign: "right",
  },
  /* The one line the client wants picked out in the accent colour — it is the
     answer people actually came for, the rest is supporting detail. */
  popular: {
    fontSize: theme.font.size[2],
    color: GOLD,
    paddingTop: theme.spacing.core["25"],
  },
  locked: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.core["50"],
    paddingBottom: theme.spacing.core["50"],
    _web: { cursor: "pointer" as never },
  },
  empty: {
    fontSize: theme.font.size[2],
    color: theme.color.foreground.primary,
    paddingBottom: theme.spacing.core["50"],
  },
  lockedText: {
    fontSize: theme.font.size[2],
    color: theme.color.foreground.primary,
  },
}));
