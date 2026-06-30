import { useFixturesLifetimeStats } from "@/api/fixtures";
import { Row } from "@/components/Row";
import { SmallStatItem } from "./SmallStat";
import { spacing } from "@/theme/spacing";
import * as color from "@/theme/color/core";

interface LifetimeStatsProps {
  userId: string | null;
}

export const LifetimeStats = ({ userId }: LifetimeStatsProps) => {
  const { data } = useFixturesLifetimeStats(userId);

  if (!data) return null;

  const correctOutcomePercentage = `${Math.round((data.correct_outcomes! / data.submissions!) * 1000) / 10}%`;
  const correctResultPercentage = `${data.correct_results}`;
  const pointsPerGame = `${Math.round((data.points! / data.submissions!) * 100) / 100}`;

  return (
    <Row
      style={{
        marginBottom: spacing.core["100"],
        paddingBottom: spacing.core["100"],
        borderBottomWidth: 1,
        borderColor: color.core["purple-700"],
        marginHorizontal: spacing.page.horizontal,
      }}
    >
      <SmallStatItem value={pointsPerGame} label={["Point", "per bud"]} />
      <SmallStatItem value={correctResultPercentage} label={["Pletskud"]} />
      <SmallStatItem value={correctOutcomePercentage} label={["Korrekt", "1-X-2"]} />
    </Row>
  );
};
