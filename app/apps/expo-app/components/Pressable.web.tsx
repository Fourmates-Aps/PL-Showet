import { Pressable as RNPressable } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { PressableProps } from "./Pressable";

export const Pressable = ({
  // scale = DEFAULT_PRESSABLE_SCALE,
  // opacity = DEFAULT_PRESSABLE_OPACITY,
  style,
  children,
  onPress,
  ...props
}: PressableProps) => {
  return (
    <RNPressable onPress={onPress} style={[styles.pressable, style]} {...props}>
      {children}
    </RNPressable>
  );
};

export const styles = StyleSheet.create({
  pressable: {
    _web: {
      cursor: "pointer",
    },
  },
});
