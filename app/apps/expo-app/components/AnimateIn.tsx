import { dimension } from "@/theme/dimension";
import { motion } from "@/theme/motion";
import { ReactNode, useEffect } from "react";
import { StyleProp, ViewStyle } from "react-native";
import Animated, { EasingFunction, EasingFunctionFactory, useSharedValue, withDelay, withTiming } from "react-native-reanimated";

export interface AnimateInProps {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  delay?: number;
  duration?: number;
  testID?: string;
  easing?: EasingFunction | EasingFunctionFactory;
  initialPosition?: number;
  onAnimationEnd?: () => void;
}

export const AnimateIn = ({
  style,
  delay = 0,
  duration = motion.duration.text.reveal,
  easing = motion.easing.text.reveal,
  initialPosition = dimension.core[100],
  children,
  onAnimationEnd,
}: AnimateInProps) => {
  const translateY = useSharedValue(initialPosition);

  useEffect(() => {
    translateY.value = withDelay(delay, withTiming(0, { duration, easing }));

    if (!onAnimationEnd) return;

    setTimeout(() => {
      onAnimationEnd?.();
    }, delay + duration);
  }, [delay, duration, onAnimationEnd]);

  return <Animated.View style={[style, { transform: [{ translateY }] }]}>{children}</Animated.View>;
};
