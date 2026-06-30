import { Text } from "@/components/text/Text";
import { spacing } from "@/theme/spacing";
import { View } from "react-native";

export const LeaderboardEmpty = () => {
  return (
    <View style={{ marginTop: spacing.core[200] }}>
      <Text align="center">Runden er ikke startet endnu</Text>
    </View>
  );
};
