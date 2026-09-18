import { spacing } from "@/theme/spacing";
import { useMemo } from "react";
import { KeyboardStickyView, KeyboardStickyViewProps } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { Gradient } from "./Gradient";

type Offset = "none" | "button-only" | "full";

interface BottomOverlayProps extends Omit<KeyboardStickyViewProps, "offset"> {
  activeOffset?: Offset;
  /**
   * Ground colour for the bar and for the fade above it. Defaults to the app
   * background, so every existing caller renders exactly as before; pass one
   * only on a screen that sits on a different ground.
   */
  backgroundColor?: string;
}

const openedOffset: Record<Offset, number> = {
  none: 0,
  "button-only": -spacing.core[75],
  full: -spacing.core[150],
};

const BottomOverlay = ({ children, activeOffset = "button-only", backgroundColor, style }: BottomOverlayProps) => {
  const { bottom } = useSafeAreaInsets();

  const paddingBottom = Math.max(bottom, spacing.core[100]);
  const opened = paddingBottom + openedOffset[activeOffset];

  const offset = useMemo(() => ({ closed: 0, opened }), [opened]);

  // const animatedValue = useAnimatedStyle(() => {
  //   const offset = activeOffset === "button-only" ? -40 : 0;

  //   return {
  //     transform: [{ translateY: -Math.max(animatedKeyboardHeight.value + offset, 0) }],
  //   };
  // });

  return (
    <KeyboardStickyView offset={offset} style={[styles.container, { paddingBottom }, !!backgroundColor && { backgroundColor }, style]}>
      <>
        {backgroundColor ? (
          <LinearGradient colors={[`${backgroundColor}00`, backgroundColor]} style={styles.gradient} pointerEvents="none" />
        ) : (
          <Gradient.BottomOverlay style={styles.gradient} pointerEvents="none" />
        )}
        {children}
      </>
    </KeyboardStickyView>
  );
};

BottomOverlay.displayName = "BottomOverlay";

const styles = StyleSheet.create((theme) => ({
  container: {
    backgroundColor: theme.color.background.primary,
    paddingHorizontal: theme.spacing.page.horizontal,
  },
  // container: {
  //   /* This trick is to make sure no content is visible underneath BottomOverlay when keyboard is moving up/down */
  //   // marginBottom: isIOS ? -theme.dimension.bottomOverlay.buffer : 0,
  //   // paddingBottom: isIOS ? theme.dimension.bottomOverlay.buffer + theme.spacing.core[0] : 0,
  //   // minHeight: theme.dimension.bottomOverlay.minHeight + (isIOS ? theme.dimension.bottomOverlay.buffer : 0),
  // },
  gradient: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 60,
    top: -60,
  },
}));

export { BottomOverlay };
