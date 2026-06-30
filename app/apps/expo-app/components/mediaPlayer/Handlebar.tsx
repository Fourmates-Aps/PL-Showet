import { core } from "@/theme/color/core";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export const Handlebar = () => {
  return (
    <View style={styles.handleBarContainer}>
      <View style={styles.handleBar(30)} />
      <View style={styles.handleBar(24)} />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  handleBarContainer: {
    height: theme.dimension.mediaPlayer.snapPointDifference,
    justifyContent: "center",
    alignItems: "center",
    gap: 2,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  handleBar: (width: number) => ({
    width,
    height: 2,
    borderRadius: 1,
    backgroundColor: core["purple-100"],
    opacity: 0.35,
  }),
}));
