import { StyleProp, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Row } from "../../Row";

type LeaderboardRowProps = {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
};

export const LeaderboardRow = ({ style, children }: LeaderboardRowProps) => {
  return <Row style={[styles.row, style]}>{children}</Row>;
};

export const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flex: 1,
    gap: theme.spacing.core["50"],
    paddingRight: theme.spacing.page.horizontal,
  },
}));
