import { core } from "@/theme/color/core";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "../text/Text";
import { dimension } from "@/theme/dimension";
import { BlurView } from "expo-blur";

interface InfoProps {
  children: string;
}

export const Info = ({ children }: InfoProps) => (
  <View style={{ position: "relative" }}>
    <View style={styles.container}>
      <View style={styles.inner}>
        <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFillObject} />
        <Text variant="fixture" style={styles.text} align="center">
          {children}
        </Text>
      </View>
    </View>
  </View>
);

const WIDTH = dimension.fixtures.infoWidth;
const HEIGHT = dimension.fixtures.infoWidth;

const styles = StyleSheet.create((theme) => ({
  container: {
    position: "absolute",
    zIndex: 10,
    width: WIDTH,
    height: HEIGHT,
    top: theme.dimension.fixtures.height / 2 - HEIGHT / 2,
    borderRadius: theme.dimension.borderRadius.round,
    transform: [{ translateX: -WIDTH / 2 }],
    justifyContent: "center",
    alignItems: "center",
    boxShadow: theme.shadow.medium,
    overflow: "hidden",
    // aspectRatio: 1,
  },
  inner: {
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: `${core["neutral-100"]}cc`,
  },
  text: {
    color: core["neutral-800"],
    lineHeight: HEIGHT,
    width: WIDTH,
    transform: [{ translateX: -1 }],
  },
}));
