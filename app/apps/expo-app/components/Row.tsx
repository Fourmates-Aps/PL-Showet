import { View, ViewProps } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export const Row = ({ style, ...props }: ViewProps) => <View style={[styles.container, style]} {...props} />;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
  },
});
