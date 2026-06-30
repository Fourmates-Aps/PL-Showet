import { dimension } from "@/theme/dimension";
import { EnforceRequired } from "@/utils/typings";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "@/components/icon/Icon";

export type StatProgressProps = {
  current: number;
  previous?: number;
  preferLower?: boolean;
  animated?: boolean;
};

type Progress = "positive" | "negative" | "same";

const getProgress = ({ current, previous, preferLower }: EnforceRequired<StatProgressProps, "previous">) => {
  if (previous === current) return 0;

  if (preferLower) {
    return previous > current ? 1 : -1;
  }

  return previous < current ? 1 : -1;
};

const offset = 10;

export const StatProgressContainer = ({ current, previous, preferLower = false, animated = true }: StatProgressProps) => {
  const animatedValue = useSharedValue(0);
  const containerAnimatedValue = useSharedValue(1);
  const previousLiveValueRef = useRef(previous);

  const negativeStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: animatedValue.value * -offset - offset }],
    opacity: animatedValue.value * -1,
  }));

  const positiveStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: animatedValue.value * -offset + offset }],
    opacity: animatedValue.value,
  }));

  useEffect(() => {
    if (previous === current) {
      return;
    }

    const didInitialize = previousLiveValueRef.current !== undefined;

    const delay = didInitialize ? 800 : 400;

    if (!animated && previous) {
      const progress = getProgress({ current, previous, preferLower });
      animatedValue.value = progress;
      previousLiveValueRef.current = undefined;
      return;
    }

    if (animated && previousLiveValueRef.current) {
      if (didInitialize) {
        containerAnimatedValue.value = withSequence(
          withTiming(0, { duration: 400, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 400, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 400, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 400, easing: Easing.inOut(Easing.ease) }),
        );
      } else {
        containerAnimatedValue.value = withDelay(
          1400,
          withSequence(
            withTiming(0, { duration: 400, easing: Easing.inOut(Easing.ease) }),
            withTiming(1, { duration: 400, easing: Easing.inOut(Easing.ease) }),
          ),
        );
      }

      const progress = getProgress({ current, previous: previousLiveValueRef.current, preferLower });
      animatedValue.value = withDelay(delay, withTiming(progress, { duration: 800, easing: Easing.inOut(Easing.ease) }));
    }

    previousLiveValueRef.current = current;
  }, [current, previous, preferLower, animated]);

  return (
    <Animated.View style={[{ opacity: containerAnimatedValue }, styles.container]}>
      <Animated.View style={[negativeStyle, styles.container, styles.iconContainer]}>
        <StatProgress progress="negative" />
      </Animated.View>

      <Animated.View style={[positiveStyle, styles.container, styles.iconContainer]}>
        <StatProgress progress="positive" />
      </Animated.View>
    </Animated.View>
  );
};

const StatProgress = ({ progress }: { progress: Progress }) => {
  return (
    <View style={styles.icon(progress)}>
      <Icon
        name={progress === "positive" ? "ArrowBigUpLines" : "ArrowBigDownLines"}
        size="xxs"
        variant="filled"
        color={progress === "positive" ? "onSuccess" : "onAttention"}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  container: {
    width: dimension.core[150],
    height: dimension.core[150],
    marginRight: dimension.core[50],
    // position: "absolute",
    // transform: [{ translateX: -dimension.core[150] - dimension.core[50] }],
  },
  iconContainer: {
    position: "absolute",
  },
  icon: (progress: Progress) => ({
    width: theme.dimension.core[150],
    height: theme.dimension.core[150],
    borderRadius: theme.dimension.borderRadius.round,
    alignItems: "center",
    justifyContent: "center",
    visibility: progress === "same" ? "hidden" : "visible",
    backgroundColor: progress === "positive" ? "#14B856" : theme.color.background.attention,
  }),
}));
