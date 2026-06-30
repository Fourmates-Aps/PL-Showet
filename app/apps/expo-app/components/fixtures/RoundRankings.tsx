import { useFixturesRoundRankings } from "@/api/fixtures";
import { core } from "@/theme/color/core";
import { spacing } from "@/theme/spacing";
import { LinearGradient, useFont, vec } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Area, CurveType, Line } from "victory-native";
import { Chart } from "../charts/Chart";
import { Text } from "../text/Text";
import { isWeb } from "@/utils/isIOS";

const CURVE_TYPE: CurveType = "bumpX";

interface RoundRankingsProps {
  userId: string | null;
  seasonId?: string;
}

export const RoundRankings = ({ userId, seasonId }: RoundRankingsProps) => {
  const { data } = useFixturesRoundRankings(userId, seasonId);
  const font = useFont(require("@/assets/fonts/Lato-Bold.ttf"), 10);

  const maxY = useMemo(() => {
    return data ? data.reduce((acc, item) => Math.max(acc, item.overall_rank + 500), 2000) : 2000;
  }, [data]);

  if (isWeb) return null;

  if (!data || !userId || data.length < 5) return null;

  return (
    <View style={styles.container}>
      <Text align="center" variant="bold">
        Historik
      </Text>

      <Chart
        data={data}
        xKey="round_number"
        yKeys={["overall_rank"]}
        domain={{ y: [maxY, 0] }}
        domainPadding={{ top: 4, right: 4 }}
        padding={{ left: spacing.page.horizontal, right: spacing.page.horizontal, bottom: 8 }}
        yAxis={[
          {
            tickCount: 5,
            lineWidth: 1,
            lineColor: core["purple-800"],
            font,
            labelColor: core["purple-200"],
            formatYLabel: (value) => (value === 0 ? "1" : value.toString()),
          },
        ]}
        xAxis={{
          font,
          labelColor: core["purple-200"],
          tickCount: data.length,
          lineWidth: 0,
          lineColor: core["purple-800"],
          tickValues: data.map((item) => item.round_number),
          // formatXLabel: (value) => `Runde ${value}`,
        }}
        // axisOptions={{ font }}
      >
        {({ points, chartBounds }) => (
          <>
            <Line points={points.overall_rank} color={core["gold-400"]} strokeWidth={3} curveType={CURVE_TYPE} />
            <Area points={points.overall_rank} y0={chartBounds.bottom} curveType={CURVE_TYPE}>
              <LinearGradient colors={[core["gold-400"], "transparent"]} start={vec(0, 0)} end={vec(0, 256)} />
            </Area>
          </>
        )}
      </Chart>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    height: 300,
    width: theme.dimension.page.width,
    marginTop: theme.dimension.core[100],
    marginBottom: theme.dimension.core[100],
  },
}));
