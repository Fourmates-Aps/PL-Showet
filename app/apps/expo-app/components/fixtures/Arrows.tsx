import { dimension } from "@/theme/dimension";
import { Entypo } from "@expo/vector-icons";
import { StyleProp, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Pressable } from "../Pressable";
import { ComponentProps } from "react";

interface ArrowsProps {
  style?: StyleProp<ViewStyle>;
  leftProps: Omit<ArrowProps, "name">;
  rightProps: Omit<ArrowProps, "name">;
}

interface ArrowProps {
  onPress: () => void;
  name: ComponentProps<typeof Entypo>["name"];
  disabled?: boolean;
}

const Arrow = ({ onPress, name, disabled }: ArrowProps) => (
  <Pressable onPress={onPress} style={styles.arrowContainer(disabled)} hitSlop={0} disabled={disabled}>
    <Entypo name={name} size={dimension.icon.xs} style={styles.arrow} />
  </Pressable>
);

export const Arrows = ({ style, leftProps, rightProps }: ArrowsProps) => {
  return (
    <View style={[styles.container, style]}>
      <Arrow name="chevron-left" {...leftProps} />
      <Arrow name="chevron-right" {...rightProps} />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    flex: 1,
    transform: [{ translateX: 5 }],
  },
  arrowContainer: (disabled: ArrowProps["disabled"]) => ({
    // width: 14,
    opacity: disabled ? 0.5 : 1,
    position: "relative",
    zIndex: disabled ? 0 : 2,
  }),
  arrow: {
    color: theme.color.foreground.onInverse,
    // padding: 10,
  },
}));
