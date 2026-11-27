import { dimension } from "@/theme/dimension";
import { View, ViewStyle, StyleProp, LayoutChangeEvent, TouchableOpacity } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "./icon/Icon";

/** Amount the card "drags" after the pan. A higher number means slower movement */
const FRICTION = 6;

/** Point to always trigger a dismissal */
const DISMISSAL_THRESHOLD = -200;

/** Point to trigger dismissal if velocity is high enough */
const HIGH_VELOCITY_DISMISSAL_THRESHOLD = -75;

/** Minimum velocity to be considered high */
const HIGH_VELOCITY_THRESHOLD = -1200;

/** Amount of which the panMaxNegativeVelocity decreases per pan when not increasing */
const VELOCITY_DECREASE = 400;

export interface SwipeToDismissProps {
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  displayCloseButton?: boolean;
  onClose?: () => void;
}

export const SwipeToDismiss = ({ style, children, containerStyle, displayCloseButton = true, onClose }: SwipeToDismissProps) => {
  const translateX = useSharedValue(0);
  const panMaxNegativeVelocity = useSharedValue(0);
  const scale = useSharedValue(1);
  const containerHeight = useSharedValue<number | null>(null);

  const gesture = Gesture.Pan()
    /**
     * Without this the pan had no activation threshold at all, so it claimed the
     * touch the moment a finger moved a single pixel — and a finger always moves
     * a pixel or two during a tap. React Native then cancelled the press on
     * whatever was underneath, which is why the buttons inside `Message` cards
     * ("Bliv påmindet", "Hent i App Store", "Lås op", "Se fuld profil") did
     * nothing no matter how often they were tapped. Pressing harder made it
     * worse, because more movement activated the pan more reliably.
     *
     * 10pt in either direction: a tap never reaches it, a deliberate swipe
     * passes it immediately, and a vertical drag no longer competes with the
     * surrounding ScrollView. This only ever narrows when the gesture takes
     * over, so nothing that worked before can stop working.
     */
    .activeOffsetX([-10, 10])
    .onBegin(() => {
      scale.value = withSpring(0.98);
    })
    .onUpdate((e) => {
      /* Don't react to anything dragging to the right */
      if (e.translationX > 0) return;

      scale.value = withSpring(1);
      translateX.value = e.translationX / (1 + FRICTION / 10);

      /* Lower number means increasing velocity */
      const isVelocityIncreasing = e.velocityX < panMaxNegativeVelocity.value;

      if (isVelocityIncreasing) {
        panMaxNegativeVelocity.value = e.velocityX;
        return;
      }

      panMaxNegativeVelocity.value += VELOCITY_DECREASE;
    })
    .onFinalize((e) => {
      const didOnlyPress = e.state === 1;
      const didSwipeEnough = e.translationX <= DISMISSAL_THRESHOLD;
      const didSwipeEnoughWithHighVelocity =
        e.translationX <= HIGH_VELOCITY_DISMISSAL_THRESHOLD && panMaxNegativeVelocity.value < HIGH_VELOCITY_THRESHOLD;

      const didDismiss = didSwipeEnough || didSwipeEnoughWithHighVelocity;

      if (didDismiss) {
        translateX.value = withSpring(-dimension.page.width, { damping: 10, velocity: e.velocityX / 2 });

        containerHeight.value = withDelay(100, withSpring(0, { damping: 16, overshootClamping: true }));

        if (onClose) {
          runOnJS(onClose)();
        }
        return;
      }

      if (didOnlyPress) {
        return;
      }

      scale.value = withSpring(1);
      translateX.value = withSpring(0, { damping: 80 });

      panMaxNegativeVelocity.value = 0;
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    opacity: interpolate(translateX.value, [DISMISSAL_THRESHOLD + 20, DISMISSAL_THRESHOLD + 150, 0], [0, 1, 1], "clamp"),
    height: containerHeight.value ?? "auto",
  }));

  const handleLayout = (event: LayoutChangeEvent) => {
    if (containerHeight.value !== null) {
      /* Already initialized */
      return;
    }

    containerHeight.value = event.nativeEvent.layout.height;
  };

  const handleClose = () => {
    translateX.value = withSpring(-dimension.page.width, { damping: 10, velocity: 1 });
    containerHeight.value = withDelay(100, withSpring(0, { damping: 16, overshootClamping: true }));
  };

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[animatedStyle, { overflow: "hidden" }, containerStyle]}>
        <View style={style} onLayout={handleLayout}>
          {children}

          {!!displayCloseButton && (
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Icon name="X" size="xs" color="dimmed" />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create((theme) => ({
  closeButton: {
    position: "absolute",
    top: theme.spacing.core[50],
    right: theme.spacing.core[50],
  },
}));
