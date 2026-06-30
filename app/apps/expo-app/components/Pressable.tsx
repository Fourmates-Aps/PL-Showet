import { StyleProp, ViewStyle } from "react-native";
import { Pressable as RNGHPressable, PressableProps as RNGHPressableProps } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

export interface PressableProps
  extends Pick<
    RNGHPressableProps,
    "disabled" | "onPress" | "testID" | "accessibilityLabel" | "accessibilityRole" | "accessibilityState" | "onTouchStart"
  > {
  scale?: number;
  opacity?: number;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}

const PressableComponent = Animated.createAnimatedComponent(RNGHPressable);

export const DEFAULT_PRESSABLE_SCALE = 0.9;
export const DEFAULT_PRESSABLE_OPACITY = 1;

export const Pressable = ({
  scale = DEFAULT_PRESSABLE_SCALE,
  opacity = DEFAULT_PRESSABLE_OPACITY,
  style,
  children,
  containerStyle,
  ...props
}: PressableProps) => {
  const pressed = useSharedValue(false);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withSpring(pressed.value ? opacity : 1),
    transform: [{ scale: withSpring(pressed.value ? scale : 1) }],
  }));

  const handlePressIn = () => {
    pressed.value = true;
  };

  const handlePressOut = () => {
    pressed.value = false;
  };

  return (
    <PressableComponent
      pressRetentionOffset={0}
      style={[styles.pressable, animatedStyle, containerStyle, style]}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      {...props}
      hitSlop={20}
    >
      {children}
    </PressableComponent>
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
