import { Easing, EasingFunction, EasingFunctionFactory } from "react-native-reanimated";

export const easing: Record<string, EasingFunction | EasingFunctionFactory> = {
  linear: Easing.linear,
  standard: Easing.bezier(0.25, 0.1, 0.25, 1.0),
  // expoIn: Easing.in(Easing.exp),
  // expoOut: Easing.out(Easing.exp),
  expoInOut: Easing.inOut(Easing.exp),
  cubicIn: Easing.in(Easing.cubic),
  cubicOut: Easing.out(Easing.cubic),
  cubicInOut: Easing.inOut(Easing.cubic),
};
