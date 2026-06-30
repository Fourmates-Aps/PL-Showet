import { StyleProp, TouchableOpacity, TouchableOpacityProps, View, ViewStyle } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export interface PressableProps
  extends Pick<TouchableOpacityProps, "disabled" | "onPress" | "testID" | "accessibilityLabel" | "accessibilityRole" | "accessibilityState"> {
  scale?: number;
  opacity?: number;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

export const DEFAULT_PRESSABLE_SCALE = 0.9;
export const DEFAULT_PRESSABLE_OPACITY = 1;

export const Pressable = ({ opacity, style, children, containerStyle, disabled, ...props }: PressableProps) => {
  return (
    <View style={containerStyle}>
      <TouchableOpacity
        disabled={disabled ?? undefined}
        activeOpacity={opacity}
        pressRetentionOffset={0}
        style={[styles.pressable, style]}
        hitSlop={0}
        {...props}
      >
        {children}
      </TouchableOpacity>
    </View>
  );
};

export const styles = StyleSheet.create({
  pressable: {
    overflow: "hidden",

    _web: {
      cursor: "pointer",
    },
  },
});
