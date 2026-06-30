import { View } from "react-native";
import { Text } from "../../text/Text";
import { StyleSheet } from "react-native-unistyles";
import { LeaderboardRow } from "./LeaderboardRow";

export const LeaderboardHeader = () => {
  return (
    <LeaderboardRow style={styles.container}>
      <View style={styles.rank}>
        <Text align="right">#</Text>
      </View>
      <Text style={styles.points} align="right">
        Point
      </Text>
    </LeaderboardRow>
  );
};

export const styles = StyleSheet.create((theme) => ({
  container: {
    paddingTop: theme.spacing.core[150],
  },
  rank: {
    width: theme.dimension.fixtures.leaderboardRankColumnWidth,
  },
  points: {
    width: theme.dimension.core[400],
    alignItems: "flex-end",
  },
}));
