import { core } from "@/theme/color/core";
import { BlurView } from "expo-blur";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "../text/Text";
import { FixturesMatch } from "@/types/Fixtures";
import { isIOS } from "@/utils/isIOS";

interface TimeProps {
  timestamp: FixturesMatch["starts_at"];
}

export const Time = ({ timestamp }: TimeProps) => (
  <View style={styles.container}>
    <View style={styles.time}>
      {!!isIOS && <BlurView intensity={100} style={StyleSheet.absoluteFillObject} tint="extraLight" />}
      <Text variant="black" align="center" size={4} style={styles.text}>
        {new Date(timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create((theme) => ({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    flexDirection: "row",
    alignItems: "center",

    _web: {
      top: "50%",
      right: "auto",
      bottom: "auto",
      left: "50%",
      transform: "translate(-50%, -50%)",
    },
  },
  time: {
    backgroundColor: `${core["neutral-100"]}cc`,
    paddingHorizontal: theme.spacing.core[50],
    paddingVertical: theme.spacing.core[25],
    borderRadius: theme.dimension.borderRadius.round,
    alignItems: "center",
    flex: 0,
    overflow: "hidden",

    _web: {
      minWidth: 60,
    },
  },
  text: {
    color: core["neutral-800"],
  },
}));
