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
    <RNPressable onPress={onPress as any} style={[styles.pressable, style as any]} {...props}>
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
