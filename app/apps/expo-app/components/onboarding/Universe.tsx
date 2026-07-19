import { icon, IconSize } from "@/theme/dimension/icon";
import { motion } from "@/theme/motion";
import { useEffect } from "react";
import Animated, { useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { StyleSheet } from "react-native-unistyles";
import { Avatar, AvatarProps } from "../Avatar";
import { useAssets } from "expo-asset";
import { Image } from "../Image";

const BRACKETS = 7;
const BASE_DELAY = motion.core.duration[800];
const BRACKET_DELAY = motion.core.duration[200];
const BRACKET_DURATION = motion.core.duration[2000];

export const TOTAL_DURATION = BASE_DELAY + BRACKET_DELAY * BRACKETS;

const people: (Omit<PersonProps, "index" | "image"> & { image: number })[] = [
  { x: 0, y: -160, size: "s", image: require("@/assets/images/profilepic/41.jpg") },
  { x: 20, y: -120, size: "s", image: require("@/assets/images/profilepic/15.jpg") },
  { x: 43, y: -178, size: "s", image: require("@/assets/images/profilepic/20.jpg") },
  { x: 90, y: -120, size: "l", image: require("@/assets/images/profilepic/clark.jpg") },
  { x: 135, y: -162, size: "s", image: require("@/assets/images/profilepic/30.jpg") },
  { x: 115, y: -65, size: "s", image: require("@/assets/images/profilepic/40.jpg") },
  { x: 157, y: -102, size: "m", image: require("@/assets/images/profilepic/18.jpg") },
  { x: 175, y: -55, size: "s", image: require("@/assets/images/profilepic/44.jpg") },
  { x: 148, y: -7, size: "m", image: require("@/assets/images/profilepic/spurs.jpg") },
  { x: 174, y: 37, size: "s", image: require("@/assets/images/profilepic/23.jpg") },
  { x: 125, y: 42, size: "s", image: require("@/assets/images/profilepic/43.jpg") },
  { x: 140, y: 100, size: "m", image: require("@/assets/images/profilepic/everton.jpg") },
  { x: 140, y: 152, size: "s", image: require("@/assets/images/profilepic/brandt.jpg") },
  { x: 102, y: 188, size: "s", image: require("@/assets/images/profilepic/31.jpg") },
  { x: 78, y: 143, size: "l", image: require("@/assets/images/profilepic/daniel.jpg") },
  { x: -5, y: 135, size: "s", image: require("@/assets/images/profilepic/42.jpg") },
  { x: 22, y: 188, size: "m", image: require("@/assets/images/profilepic/21.jpg") },
  { x: -43, y: 172, size: "s", image: require("@/assets/images/profilepic/35.jpg") },
  { x: -90, y: 182, size: "s", image: require("@/assets/images/profilepic/37.jpg") },
  { x: -70, y: 130, size: "m", image: require("@/assets/images/profilepic/leeds.jpg") },
  { x: -130, y: 100, size: "m", image: require("@/assets/images/profilepic/32.jpg") },
  { x: -128, y: 152, size: "s", image: require("@/assets/images/profilepic/11.jpg") },
  { x: -115, y: 42, size: "s", image: require("@/assets/images/profilepic/hammers.jpg") },
  { x: -150, y: 10, size: "s", image: require("@/assets/images/profilepic/38.jpg") },
  { x: -120, y: -40, size: "l", image: require("@/assets/images/profilepic/jonatan.jpg") },
  { x: -130, y: -115, size: "m", image: require("@/assets/images/profilepic/10.jpg") },
  { x: -79, y: -90, size: "s", image: require("@/assets/images/profilepic/wolves.jpg") },
  { x: -95, y: -160, size: "s", image: require("@/assets/images/profilepic/southampton.jpg") },
  { x: -47, y: -188, size: "s", image: require("@/assets/images/profilepic/27.jpg") },
  { x: -40, y: -128, size: "m", image: require("@/assets/images/profilepic/13.jpg") },
] as const;

const images = people.map((person) => person.image);

interface PersonProps {
  size: IconSize;
  x: number;
  y: number;
  index: number;
  image: any;
}

const Person = ({ x, y, size, image, index }: PersonProps) => {
  const scale = useSharedValue(0.25);
  const opacity = useSharedValue(0);
  const delay = BASE_DELAY + (index % BRACKETS) * BRACKET_DELAY;

  useEffect(() => {
    scale.value = withDelay(
      delay,
      withTiming(1, {
        duration: BRACKET_DURATION,
        easing: motion.core.easing.cubicOut,
      }),
    );

    opacity.value = withDelay(
      delay,
      withTiming(1, {
        duration: BRACKET_DURATION,
        easing: motion.core.easing.cubicInOut,
      }),
    );
  }, [delay]);

  return (
    <Animated.View style={[styles.container((size = "m")), { opacity, transform: [{ scale }, { translateX: x }, { translateY: y }] }]}>
      <Image source={image} style={{ width: "100%", height: "100%" }} contentFit="cover" />
    </Animated.View>
  );
};

export const Universe = () => {
  const [assets, loading] = useAssets(images);

  if (!assets || loading) return null;

  return people.map((props, index) => <Person key={`person-${index}`} {...props} index={index} image={{ uri: assets[index].uri }} />);
};

const styles = StyleSheet.create((theme) => ({
  container: (size: IconSize) => ({
    borderRadius: theme.dimension.borderRadius.round,
    backgroundColor: theme.color.background.secondary,
    position: "absolute",
    overflow: "hidden",
    width: icon[size],
    height: icon[size],
    marginLeft: -icon[size] / 2,
    marginTop: -icon[size] / 2,
  }),
}));
