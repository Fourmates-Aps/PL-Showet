import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { IconX } from "@tabler/icons-react-native";
import { Profile } from "@/types/Profile";
import { MembershipCard } from "./MembershipCard";

interface MembershipCardModalProps {
  visible: boolean;
  onClose: () => void;
  profile: Profile;
}

const ENTER_MS = 320;
const EXIT_MS = 200;

/**
 * Full-screen pop-up that reveals the digital PL Klubben card (the same
 * component used at /medlemskort) with a spring-scale + slight 3D tilt.
 * Web-only overlay — mirrors the fixed/z-index convention used by the
 * video overlay (components/landing/VideoPlayer.tsx).
 */
export const MembershipCardModal = ({ visible, onClose, profile }: MembershipCardModalProps) => {
  const [mounted, setMounted] = useState(visible);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      progress.value = withTiming(1, { duration: ENTER_MS, easing: Easing.out(Easing.back(1.4)) });
    } else if (mounted) {
      progress.value = withTiming(0, { duration: EXIT_MS, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [visible]);

  useEffect(() => {
    if (!mounted || typeof document === "undefined") return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [mounted, onClose]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { scale: 0.8 + progress.value * 0.2 },
      { translateY: (1 - progress.value) * 36 },
      { rotateX: `${(1 - progress.value) * -20}deg` },
    ],
  }));

  if (!mounted) return null;

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable style={styles.backdropPress} onPress={onClose} aria-label="Luk medlemskort" />
      </Animated.View>

      <View style={styles.centerWrap} pointerEvents="box-none">
        <Animated.View style={[styles.cardWrap, cardStyle]}>
          <Pressable style={styles.closeBtn} onPress={onClose} aria-label="Luk">
            <IconX size={18} color="#FAF9FB" />
          </Pressable>
          <MembershipCard profile={profile} />
        </Animated.View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    _web: { position: "fixed" as any, top: 0, left: 0, right: 0, bottom: 0, zIndex: 1200 },
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(8,0,12,0.78)",
    _web: { backdropFilter: "blur(10px)" as any },
  },
  backdropPress: {
    ...StyleSheet.absoluteFillObject,
    _web: { cursor: "pointer" as any },
  },
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    _web: { perspective: 1400 as any },
  },
  cardWrap: {
    position: "relative",
    width: "100%",
    maxWidth: 400,
  },
  closeBtn: {
    position: "absolute",
    top: -18,
    right: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(20,0,26,0.92)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
    _web: { cursor: "pointer" as any },
  },
});
