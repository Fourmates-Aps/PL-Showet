import { Angle } from "@/theme/dimension/angle";
import { aspectRatio } from "@/theme/dimension/aspectRatio";
import { page } from "@/theme/dimension/page";
import { extractBottomOverlayFromChildren } from "@/utils/extractBottomOverlayFromChildren";
import { router } from "expo-router";
import type { PropsWithChildren } from "react";
import { ScrollView, View } from "react-native";
import Animated, { useAnimatedRef, useAnimatedStyle, useScrollViewOffset } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { Icon } from "./icon/Icon";
import { Pressable } from "./Pressable";
import { tan } from "@/utils/trigonometry";
import { isIOS } from "@/utils/isIOS";
import { core } from "@/theme/color/core";
import { Image } from "./Image";

// export const HEADER_HEIGHT = Dimensions.get("screen").width;
const DEFAULT_IMAGE_HEIGHT = page.width / aspectRatio.episodeScreenImage;

type Props = PropsWithChildren<{
  image: string;
  title?: string;
  height?: number;
  bare?: boolean;
  fullscreen?: boolean;
  displayCloseButton?: boolean;
  /**
   * Overrides the page ground — the body, the angled shape under the hero and
   * the container behind both. Defaults to the app background, so the collection
   * and episode screens render exactly as before.
   */
  backgroundColor?: string;
}>;

export function ParallaxScrollView({
  children,
  image,
  height = DEFAULT_IMAGE_HEIGHT,
  bare = false,
  fullscreen = false,
  displayCloseButton = true,
  backgroundColor,
}: Props) {
  const { BottomOverlay, childrenWithoutBottomOverlay } = extractBottomOverlayFromChildren(children);
  const scrollRef = useAnimatedRef<any>();
  const scrollOffset = useScrollViewOffset(scrollRef);
  const bottom = 0;

  const imageAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: Math.max(1 - (scrollOffset.value / height) * 1.5, 1) }],
  }));

  const shouldDisplayCloseButton = displayCloseButton && router.canGoBack();

  // const blurAnimatedStyle = useAnimatedStyle(() => {
  //   const limit = -(IMAGE_HEIGHT - HEADER_HEIGHT - safeAreaInsets.top);
  //   const opacity = -(scrollOffset.value + limit - 15) / 100;
  //   return { opacity };
  // });

  const ground = !!backgroundColor && { backgroundColor };

  return (
    <>
      <View style={[styles.container, ground]}>
        <Animated.View style={[styles.header(height), imageAnimatedStyle]}>
          <Image style={styles.image(height)} source={{ uri: image }} contentFit="cover" />
        </Animated.View>

        <ScrollView
          ref={scrollRef}
          scrollEventThrottle={16}
          scrollIndicatorInsets={{ bottom }}
          contentContainerStyle={{ paddingBottom: bottom }}
        >
          <View style={[styles.shape("xs", height), ground]} />
          <View style={[styles.content(height, bare), ground]}>{childrenWithoutBottomOverlay}</View>
        </ScrollView>

        {shouldDisplayCloseButton && (
          <View style={styles.close(fullscreen)}>
            <Pressable onPress={() => router.dismiss()}>
              <Icon name="X" size="s" color="primary" />
            </Pressable>
          </View>
        )}
      </View>
      {BottomOverlay}
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    marginBottom: -20,
    backgroundColor: theme.color.background.primary,
  },
  header: (height: number) => ({
    width: "100%",
    position: "absolute",
    height,
    transformOrigin: isIOS ? "50% 0" : undefined /* transformOrigin crashes Android here */,
  }),
  content: (height: number, bare: boolean) => ({
    flex: 1,
    marginTop: height,
    backgroundColor: theme.color.background.primary,
    paddingTop: bare ? 0 : theme.spacing.core[50],
    paddingHorizontal: bare ? 0 : theme.spacing.page.horizontal,
    position: "relative",
    zIndex: 2,
  }),
  textContainer: {},
  image: (height: number) => ({
    width: "100%",
    height,
  }),
  text: {
    padding: theme.spacing.page.horizontal,
    marginBottom: 0,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    color: "#fff",
  },
  shape: (angle: Angle = "s", height: number) => ({
    width: theme.dimension.page.width,
    height: 200,
    backgroundColor: theme.color.background.primary,
    position: "absolute",
    zIndex: 1,
    left: 0,
    top: height - theme.dimension.page.width * tan(theme.dimension.angle[angle]),
    // transformOrigin: "100% 0%",
    transform: [
      {
        skewY: `-${theme.dimension.angle[angle]}deg`,
      },
    ],
  }),
  close: (fullscreen: boolean) => ({
    position: "absolute",
    top: theme.spacing.page.horizontal + (fullscreen ? theme.spacing.navigation.safeAreaInset : 0),
    right: theme.spacing.page.horizontal,
    zIndex: 10,
  }),
  closeIcon: {
    color: core["neutral-100"],
  },
}));
