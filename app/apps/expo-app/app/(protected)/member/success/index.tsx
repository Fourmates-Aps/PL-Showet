import { queryClient } from "@/api/client";
import { useUserProfile } from "@/api/profile";
import { Avatar } from "@/components/Avatar";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Confetti } from "@/components/confetti/Confetti";
import { LoadingPrimaryLarge } from "@/components/Loading";
import { MembersIcon } from "@/components/MembersIcon";
import { Reveal, RevealText } from "@/components/Reveal";
import { Screen } from "@/components/Screen";
import { icon } from "@/theme/dimension/icon";
import { motion } from "@/theme/motion";
import { clubs } from "@/types/club";
import { isWeb } from "@/utils/isIOS";
import { wait } from "@/utils/wait";
import { router } from "expo-router";
import { useRef } from "react";
import { View } from "react-native";
import { ConfettiMethods } from "react-native-fast-confetti";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

const BASE_DELAY = 850;
const AVATAR_DELAY = BASE_DELAY + motion.duration.text.staggerDelay * 2 + 600;
// const BOTTOM_TEXT_DELAY = AVATAR_DELAY + 2000;

export default function Success() {
  const { data, isLoading } = useUserProfile();
  const club = data?.fan_of && data.fan_of in clubs ? clubs[data.fan_of] : null;

  const animatedGrowth = useSharedValue(0);
  const confettiRef = useRef<ConfettiMethods>(null);

  const animatedIconStyle = useAnimatedStyle(() => ({
    position: "absolute",
    top: 5,
    right: 5,
    transform: [
      { scale: animatedGrowth.value },
      { rotate: `${5 + Math.sin(animatedGrowth.value * 80) * 10}deg` },
      { translateX: Math.sin(animatedGrowth.value * 50) * 1.5 },
    ],
  }));

  const startAnimation = async () => {
    animatedGrowth.value = withDelay(
      motion.core.duration[400],
      withTiming(1, { duration: motion.core.duration[1600], easing: Easing.bezier(0, 0.55, 1, 0.59) }),
    );

    await wait(motion.core.duration[1200] + 100);

    confettiRef.current?.resume?.();

    await wait(motion.core.duration[1200]);

    queryClient.invalidateQueries({ queryKey: ["profile", data?.id] });
  };

  const handleSubmit = () => {
    if (isWeb) {
      router.replace(`/profile/${data?.id}`);
      return;
    }

    router.push("/member/success/benefits");
  };

  if (isLoading) {
    return (
      <Screen variant="modal">
        <LoadingPrimaryLarge />
      </Screen>
    );
  }

  return (
    <>
      <Confetti ref={confettiRef} />
      <Screen variant="modal" contentContainerStyle={styles.screen} scrollEnabled={false}>
        <RevealText textProps={{ align: "center", variant: "bold" }} delay={BASE_DELAY}>
          {[club ? `${club.name} har fået endnu et` : "Tillykke! Du er det nyeste", " medlem i PL Klubben"]}
        </RevealText>

        {!!data && (
          <View style={styles.avatar}>
            <Reveal delay={AVATAR_DELAY} initialPosition={icon.xxxl / 2} height={icon.xxxl} onAnimationEnd={startAnimation}>
              <Avatar profile={data} size="xxxl" loading={isLoading} skeletonProps={{ color: "secondary" }} shouldDisplayMembersIcon={false} />
            </Reveal>
            <Animated.View style={animatedIconStyle}>
              <MembersIcon size="l" />
            </Animated.View>
          </View>
        )}

        <BottomOverlay>
          <Button variant="secondary" onPress={handleSubmit}>
            Se fordele
          </Button>
        </BottomOverlay>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  screen: {
    flex: 1,
    paddingHorizontal: theme.spacing.page.horizontal,
    justifyContent: "center",
    paddingTop: theme.spacing.page.insets.top,
  },
  avatar: {
    width: icon.xxxl,
    alignSelf: "center",
    marginTop: theme.spacing.core[200],
  },
  hidden: {
    visibility: "hidden",
    position: "absolute",
    height: 0,
    width: 0,
    opacity: 0,
  },
}));
