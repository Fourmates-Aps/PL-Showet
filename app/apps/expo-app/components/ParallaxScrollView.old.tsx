import type { PropsWithChildren } from "react";
import { Image, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import Animated, { useAnimatedRef, useAnimatedStyle, useScrollViewOffset } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurOverlay } from "./BlurOverlay";
import { Text } from "./text/Text";
import { core } from "@/theme/color/core";
import { Heading } from "./Heading";
import { page } from "@/theme/dimension/page";
import { aspectRatio } from "@/theme/dimension/aspectRatio";
import { Row } from "./Row";
import { dimension } from "@/theme/dimension";

const locations = [0.4, 1] as const;
const colors = [`${core["purple-800"]}00`, `${core["purple-800"]}ff`] as const;

// export const HEADER_HEIGHT = Dimensions.get("screen").width;
const IMAGE_HEIGHT = page.width / aspectRatio.episodeScreenImage;
const HEADER_HEIGHT = dimension.core[400];

type Props = PropsWithChildren<{
  image: string;
  title: string;
}>;

export default function ParallaxScrollView({ children, image, title }: Props) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollViewOffset(scrollRef);
  // const bottom = useBottomTabOverflow();
  const bottom = 0;

  const imageAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: Math.max(1 - scrollOffset.value / IMAGE_HEIGHT, 1) }],
  }));

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(-scrollOffset.value, 1) }],
  }));

  const containerAnimatedStyle = useAnimatedStyle(() => {
    if (scrollOffset.value < 0) return { transform: [{ translateY: 0 }] };

    const limit = -IMAGE_HEIGHT;

    return {
      transform: [{ translateY: Math.max(-scrollOffset.value, limit) }],
    };
  });

  // const blurAnimatedStyle = useAnimatedStyle(() => {
  //   const limit = -(IMAGE_HEIGHT - HEADER_HEIGHT - safeAreaInsets.top);
  //   const opacity = -(scrollOffset.value + limit - 15) / 100;
  //   return { opacity };
  // });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.headerContainer, containerAnimatedStyle]} pointerEvents="none">
        <Animated.View style={[styles.header, imageAnimatedStyle]}>
          <Image style={styles.image} source={{ uri: image }} />
        </Animated.View>

        <Animated.View style={[styles.textContainer, headerAnimatedStyle]}>
          <BlurOverlay colors={colors} locations={locations} style={StyleSheet.absoluteFill} />
          <Heading style={styles.text}>{title}</Heading>
          <Row style={styles.headerRow}></Row>
        </Animated.View>
      </Animated.View>
      <Animated.ScrollView
        ref={scrollRef}
        scrollEventThrottle={16}
        scrollIndicatorInsets={{ bottom }}
        contentContainerStyle={{ paddingBottom: bottom }}
      >
        <View style={styles.content}>{children}</View>
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    marginBottom: -20,
  },
  headerContainer: {
    height: IMAGE_HEIGHT,
    // overflow: "hidden",
    zIndex: 10,
    width: "100%",
    position: "absolute",
  },
  header: {
    height: IMAGE_HEIGHT,
    transformOrigin: "50% 0",
  },
  content: {
    flex: 1,
    overflow: "hidden",
    paddingTop: IMAGE_HEIGHT + HEADER_HEIGHT,
  },
  textContainer: {},
  image: {
    width: "100%",
    height: IMAGE_HEIGHT,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    top: 0,
    justifyContent: "flex-end",
  },
  text: {
    padding: theme.spacing.page.horizontal,
    marginBottom: 0,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    color: "#fff",
  },
  headerRow: {
    backgroundColor: theme.color.background.primary,
    height: HEADER_HEIGHT,
    position: "absolute",
    bottom: -HEADER_HEIGHT,
    left: 0,
    right: 0,
  },
}));
