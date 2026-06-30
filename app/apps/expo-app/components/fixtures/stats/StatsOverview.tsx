import { useFixturesRounds, useFixturesStats } from "@/api/fixtures";
import { Row } from "@/components/Row";
import { FixturesRound, FixturesStats } from "@/types/Fixtures";
import { useConfig } from "@/utils/useConfig";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { StatItem } from "./StatItem";

interface FixturesStatsOverviewProps {
  style?: StyleProp<ViewStyle>;
  roundIndex: number;
  userId: string | null;
  animated: boolean;
  seasonId?: string;
}

const getStats = (roundIndex: number, rounds?: FixturesRound[], stats?: FixturesStats[]): FixturesStats | null => {
  if (!rounds || !stats) return null;

  const round = rounds?.[roundIndex];

  if (!round) return null;

  const data = stats?.find((stat) => stat.round_number === round.number && stat.season_id === round.season_id);

  if (!data && roundIndex === 0) {
    const fallback = getStats(roundIndex + 1, rounds, stats);

    if (!fallback) return null;

    return { ...fallback, rank: 0 };
  }

  return data ?? null;
};

export const StatsOverview = ({ roundIndex, style, userId, animated, seasonId }: FixturesStatsOverviewProps) => {
  const { shouldDisplayFixturesStatOverview } = useConfig();

  const { data, isLoading } = useFixturesStats({ userId, seasonId });
  const { data: rounds } = useFixturesRounds(seasonId);

  const stats = getStats(roundIndex, rounds, data);
  const previousStats = getStats(roundIndex + 1, rounds, data);

  const shouldAnimateProgress = animated && roundIndex === 0;

  const roundNumber = rounds?.[roundIndex]?.number;

  if (!shouldDisplayFixturesStatOverview) return null;

  if (!stats || !stats.total_points || !stats.overall_rank) {
    return null;
  }

  return (
    <View style={style}>
      <Row style={styles.main({ isVisible: true })}>
        <StatItem
          current={stats.total_points}
          previous={roundNumber === 1 ? 1 : previousStats?.total_points}
          label="Point total"
          loading={isLoading}
          shouldAnimateProgress={shouldAnimateProgress}
          shouldDisplayProgress={roundIndex !== 0}
        />
        <StatItem
          current={stats.overall_rank}
          previous={roundNumber === 1 ? 99999 : previousStats?.overall_rank}
          preferLower
          label="Placering"
          loading={isLoading}
          shouldAnimateProgress={shouldAnimateProgress}
          shouldDisplayProgress={roundIndex !== 0}
        />
      </Row>

      <Row style={styles.main({ isVisible: !!stats.rank })}>
        <StatItem
          current={stats.points ?? 0}
          previous={roundIndex === 0 ? 1 : previousStats?.points}
          label="Rundepoint"
          loading={isLoading}
          shouldAnimateProgress={shouldAnimateProgress}
          shouldDisplayProgress={roundIndex !== 0}
        />
        <StatItem
          preferLower
          current={stats.rank ?? previousStats?.rank ?? 0}
          previous={roundNumber === 1 ? 99999 : (previousStats?.rank ?? undefined)}
          label="Rundeplacering"
          loading={isLoading}
          shouldAnimateProgress={shouldAnimateProgress}
          shouldDisplayProgress={roundIndex !== 0}
        />
      </Row>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  main: ({ isVisible }: { isVisible: boolean }) => ({
    opacity: isVisible ? 1 : 0,
    overflow: "hidden",
    height: isVisible ? "auto" : 0,
    marginHorizontal: theme.spacing.page.horizontal,
  }),
  item: {
    width: "50%",
    height: theme.dimension.core["500"],
    alignItems: "center",
    justifyContent: "center",

    _web: {
      marginHorizontal: theme.spacing.page.horizontal,
    },
  },
}));
