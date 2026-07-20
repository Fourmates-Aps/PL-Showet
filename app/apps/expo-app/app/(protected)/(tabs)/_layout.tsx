import { Icon } from "@/components/icon/Icon";
import { MediaPlayerBottomSheet as MediaPlayer } from "@/components/mediaPlayer/BottomSheet";
import { animationBreakpoints } from "@/components/mediaPlayer/constants";
import { useMediaPlayer } from "@/components/mediaPlayer/useMediaPlayer";
import { TabBarPlayButtonBackground } from "@/components/navigation/TabBarPlayButtonBackground";
import { TabButton } from "@/components/navigation/TabButton";
import { useAnimatedTabs } from "@/components/navigation/useAnimatedTabs";
import { useSelector } from "@/redux";
import { mediaPlayerSelectors } from "@/redux/mediaPlayer.slice";
import { background } from "@/theme/color/background";
import { motion } from "@/theme/motion";
import { spacing } from "@/theme/spacing";
import { isWeb } from "@/utils/isIOS";
import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { useEffect, useRef } from "react";
import { Pressable, StyleSheet as RNStyleSheet, View } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";

const { height, safeAreaInset, paddingHorizontal, playButton } = spacing.navigation;
const { top, bottom } = animationBreakpoints;
const min = 0;
const max = spacing.navigation.height + spacing.navigation.safeAreaInset;

export const unstable_settings = isWeb ? { initialRouteName: "fixtures" } : undefined;

export default function TabLayout() {
  const { isPlaying, ...mediaPlayer } = useMediaPlayer();
  const isBottomSheetOpen = useRef(false);
  const currentlyPlaying = useSelector(mediaPlayerSelectors.selectCurrentlyPlaying);
  const currentAssetId = currentlyPlaying?.id ?? null;
  const previousAssetId = useRef<number | null>(currentAssetId);
  const previousIsPlaying = useRef<boolean>(isPlaying);
  const bottomSheetPosition = useSharedValue(0);
  const { tabs, playButton, offset } = useAnimatedTabs();

  const handleTogglePlay = () => {
    mediaPlayer.togglePlay();

    // if (!isPlaying && currentlyPlaying?.content_type === "Video") {
    //   mediaPlayer.expand();
    // }
  };

  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      ...staticStyles.container,
      ...(isWeb ? staticStyles.containerWeb : {}),
      transform: [{ translateY: isWeb ? 0 : interpolate(bottomSheetPosition.value, [top, bottom], [max, min], Extrapolation.CLAMP) }],
    };
  });

  const handleChange = (index: number) => {
    isBottomSheetOpen.current = index === 1;
  };

  useEffect(() => {
    const hasAsset = !!currentAssetId;
    const hasNewAsset = hasAsset && currentAssetId !== previousAssetId.current;
    const noLongerHasAsset = !currentAssetId && previousAssetId.current;
    const startedPlaying = !previousIsPlaying.current && isPlaying;
    const isPlayButtonVisible = offset.get() === spacing.navigation.playButton.finalOffset;

    if (hasNewAsset && startedPlaying) {
      mediaPlayer.expand();
      setTimeout(() => playButton.expand(), motion.duration.mediaPlayer.playState);
      return;
    }

    if (noLongerHasAsset && isBottomSheetOpen.current) {
      playButton.collapse();
      mediaPlayer.collapse();
      return;
    }

    if (noLongerHasAsset && !isBottomSheetOpen.current) {
      playButton.animate("out");
      return;
    }

    if (hasAsset && !isPlayButtonVisible) {
      playButton.animate("in");
      return;
    }

    previousAssetId.current = currentAssetId;
    previousIsPlaying.current = isPlaying;
  }, [currentAssetId, isPlaying]);

  return (
    <Tabs role="navigation">
      <TabSlot />
      {!isWeb && <MediaPlayer onChange={handleChange} animatedPosition={bottomSheetPosition} />}
      <TabList asChild>
        <Animated.View style={animatedContainerStyle} pointerEvents="box-none">
          {!isWeb && (
            <Animated.View style={playButton.animatedStyle} pointerEvents="box-none">
              <TabBarPlayButtonBackground />
              <View style={styles.playButtonContent} pointerEvents="box-none">
                <Pressable onPress={handleTogglePlay} pointerEvents="auto">
                  <Icon name={isPlaying ? "PlayerPause" : "PlayerPlay"} variant="filled" />
                </Pressable>
              </View>
            </Animated.View>
          )}

          <TabTrigger name="index" href="/" asChild>
            <TabButton style={tabs[0]} name="Cards" activeName="Cards" />
          </TabTrigger>

          <TabTrigger name="fixtures" href="/fixtures" asChild>
            <TabButton style={tabs[1]} name="Trophy" activeName="Trophy" />
          </TabTrigger>

          <TabTrigger name="rejser" href="/(protected)/(tabs)/rejser/index" asChild>
            <TabButton style={tabs[2]} name="Plane" activeName="Plane" />
          </TabTrigger>

          <TabTrigger name="account" href="/account" asChild>
            <TabButton style={tabs[3]} name="User" activeName="User" />
          </TabTrigger>
        </Animated.View>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  playButtonContent: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingRight: playButton.insetWidth / 2,
  },
});

const staticStyles = RNStyleSheet.create({
  container: {
    flexDirection: "row",
    paddingBottom: safeAreaInset,
    paddingHorizontal: paddingHorizontal * 2,
    justifyContent: "space-between",
    boxSizing: "content-box",
    height: height,
    backgroundColor: background.light.primary,
    // borderTopWidth: 1,
    // borderTopColor: `${background.light.tertiary}11`,
  },
  containerWeb: {
    width: "100%",
    maxWidth: 800,
    marginHorizontal: "auto",
    alignSelf: "center",
    paddingHorizontal: 0,
  },
});
