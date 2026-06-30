import { View, ViewStyle, StyleProp } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "@/components/text/Text";

interface StatusProps {
  style?: StyleProp<ViewStyle>;
}

export const StatusContainer = ({ style }: StatusProps) => {
  return <View style={[styles.container, style]}></View>;
};

export const Status = ({ style }: StatusProps) => {
  return <View style={[styles.status, style]}></View>;
};

const styles = StyleSheet.create((theme) => ({
  container: {
    width: theme.dimension.fixtures.statusSize,
    height: theme.dimension.fixtures.statusSize,
    borderRadius: theme.dimension.borderRadius.round,
    backgroundColor: theme.color.background.elevated,
  },
  status: {},
}));
