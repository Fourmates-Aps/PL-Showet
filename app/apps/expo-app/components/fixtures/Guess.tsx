import { Location } from "@/api/fixtures";
import { Text } from "@/components/text/Text";
import { core } from "@/theme/color/core";
import { duration } from "@/theme/motion/duration";
import { ClubName } from "@/types/club";
import { getClub } from "@/utils/getClub";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

interface TeamProps {
  isFocused: boolean;
  isHighlighted?: boolean;
  value?: number | null;
  location: Location;
  shortName: ClubName;
  isOwnProfile: boolean;
}

export const Guess = ({ value, isFocused, location, shortName, isHighlighted, isOwnProfile }: TeamProps) => {
  const focus = useSharedValue(0);
  const highlight = useSharedValue(1);

  const isHome = location === Location.HOME;

  useEffect(() => {
    if (isFocused) {
      focus.value = withRepeat(withTiming(1, { duration: duration.fixtures.submission }), 0, true);
    } else {
      focus.value = withTiming(0, { duration: duration.fixtures.submission });
    }
  }, [isFocused]);

  useEffect(() => {
    if (isHighlighted && !isFocused) {
      highlight.value = withRepeat(withTiming(0, { duration: duration.fixtures.submission }), 0, true);
    } else {
      highlight.value = withTiming(1, { duration: duration.fixtures.submission });
    }
  }, [isFocused, isHighlighted]);

  const animatedFocus = useAnimatedStyle(() => ({
    opacity: focus.value,
  }));

  const animatedHighlight = useAnimatedStyle(() => ({
    opacity: highlight.value,
  }));

  return (
    <View style={styles.container(isHome)}>
      <View style={styles.content}>
        <Animated.View style={[styles.background(shortName), styles.focus, animatedHighlight]} />
        <Animated.View style={[styles.border(shortName), styles.focus, animatedFocus]} />

        {!isOwnProfile && (value === null || value === undefined) && (
          <Text variant="fixture" style={styles.value(shortName)} size={4} align="center">
            ?
          </Text>
        )}

        {value !== null && value !== undefined && (
          <Text variant="fixture" style={styles.value(shortName)} size={4} align="center">
            {value}
          </Text>
        )}
      </View>
    </View>
  );
};

export const styles = StyleSheet.create((theme) => ({
  container: (isHome: boolean) => ({
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: isHome ? "flex-end" : "flex-start",

    _web: {},
  }),
  content: {
    width: theme.dimension.fixtures.guessWidth,
    height: theme.dimension.fixtures.guessWidth,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: {
      default: theme.spacing.core[0],
      xxs: theme.spacing.core[25],
      xs: theme.spacing.core[100],
    } as unknown as number,
  },
  focus: {
    position: "absolute",
    width: theme.dimension.fixtures.guessWidth,
    height: theme.dimension.fixtures.guessWidth,
    alignSelf: "center",
  },
  value: (shortName: ClubName) => ({
    color: getClub(shortName).colors.foreground,
    lineHeight: theme.dimension.fixtures.guessWidth,
    paddingHorizontal: theme.dimension.fixtures.paddingHorizontal,
  }),
  background: (shortName: ClubName) => ({
    backgroundColor: getClub(shortName).colors.submission ?? `${core["neutral-900"]}bb`,
    mixBlendMode: "multiply",
    overflow: "hidden",
    opacity: 0.4,
    borderRadius: theme.dimension.borderRadius.medium,
  }),
  border: (shortName: ClubName) => ({
    borderWidth: 2,
    borderColor: getClub(shortName).colors.foreground,
    boxSizing: "content-box",
    borderRadius: theme.dimension.borderRadius.medium + 2,
  }),
  backgroundGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  underline: {
    width: theme.dimension.fixtures.guessWidth,
    position: "absolute",
    height: 2,
    bottom: 8,
  },
}));
