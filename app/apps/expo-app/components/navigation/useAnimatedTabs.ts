import { dimension } from "@/theme/dimension";
import { motion } from "@/theme/motion";
import { spacing } from "@/theme/spacing";
import { isWeb } from "@/utils/isIOS";
import { useCallback } from "react";
import { StyleSheet as RNStyleSheet } from "react-native";
import { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

const { initialOffset, finalOffset } = spacing.navigation.playButton;
const offsetScale = 5.5;

export function useAnimatedTabs() {
  const offset = useSharedValue(initialOffset);

  const animatePlayButton = useCallback(
    (to: "in" | "out") => {
      offset.value = withTiming(to === "in" ? finalOffset : initialOffset, {
        duration: motion.duration.navigation.reveal,
        easing: motion.easing.navigation.reveal,
      });
    },
    [offset],
  );

  const animatedPlayButtonStyle = useAnimatedStyle(() => {
    return {
      ...staticStyles.playButton,
      transform: [{ translateX: offset.value - finalOffset }],
    };
  });

  const animatedItem1Style = useAnimatedStyle(() => {
    return {
      ...staticStyles.item,
      transform: [{ translateX: isWeb ? 0 : (offset.value / offsetScale) * 3.5 }],
    };
  });

  const animatedItem2Style = useAnimatedStyle(() => {
    return {
      ...staticStyles.item,
      transform: [{ translateX: isWeb ? 0 : (offset.value / offsetScale) * 2.5 }],
    };
  });

  const animatedItem3Style = useAnimatedStyle(() => {
    return {
      ...staticStyles.item,
      transform: [{ translateX: isWeb ? 0 : (offset.value / offsetScale) * 1.5 }],
    };
  });

  const animatedItem4Style = useAnimatedStyle(() => {
    return {
      ...staticStyles.item,
      transform: [{ translateX: isWeb ? 0 : (offset.value / offsetScale) * 0.5 }],
    };
  });

  const expand = useCallback(() => (offset.value = finalOffset), [offset]);
  const collapse = useCallback(() => (offset.value = initialOffset), [offset]);

  return {
    tabs: [animatedItem1Style, animatedItem2Style, animatedItem3Style, animatedItem4Style],
    playButton: {
      animate: animatePlayButton,
      expand,
      collapse,
      animatedStyle: animatedPlayButtonStyle,
    },
    offset,
  };
}

const staticStyles = RNStyleSheet.create({
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.card.padding,
  },
  playButton: {
    position: "absolute",
    top: -0.5,
  },
});
