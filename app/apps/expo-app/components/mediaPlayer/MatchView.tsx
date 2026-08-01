import { dimension } from "@/theme/dimension";
import { motion } from "@/theme/motion";
import { spacing } from "@/theme/spacing";
import { useEffect } from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import Animated, { useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Stop } from "react-native-svg";
import { StyleSheet } from "react-native-unistyles";
import { Location } from "@/api/fixtures";
import { AnimatedHeading, AnimatedHeadingProps } from "../Heading";
import { ClubName } from "../../types/club";
import { getClub } from "@/utils/getClub";

const distance_y = 20;
const distance_x = 25;

const offset = 50;
const bottom = dimension.mediaPlayer.imageBottomPosition;
const containerHeight = dimension.page.height - bottom;

const top = spacing.page.top / 2;
const w = dimension.page.width;
const h = containerHeight - top - offset;

const c = { x: w / 2, y: top + h / 2 };
const p1 = { x: c.x - distance_x, y: c.y - distance_y };
const p2 = { x: c.x + distance_x, y: c.y + distance_y };

const shape: Record<Location, string> = {
  home: `M0 0L${w} 0L${w} ${top + offset}L${p1.x} ${p1.y}L${p2.x} ${p2.y}L0 ${h + top - offset}L0 0`,
  away: `M${w} 0L${w} ${top + offset}L${p1.x} ${p1.y}L${p2.x} ${p2.y}L0 ${h + top - offset}L0 ${containerHeight}L${w} ${containerHeight}L${w} 0`,
};

type MatchViewProps = {
  style: StyleProp<ViewStyle>;
  home: ClubName;
  away: ClubName;
};

const homeTextDelay = motion.duration.mediaPlayer.matchViewBackground + motion.duration.mediaPlayer.matchViewTextDelay;
const awayTextDelay = motion.duration.mediaPlayer.matchViewBackground + motion.duration.mediaPlayer.matchViewTextDelay * 2;

export const MatchView = ({ style, home: homeId, away: awayId }: MatchViewProps) => {
  const home = getClub(homeId);
  const away = getClub(awayId);

  const imageOpacity = useSharedValue(0);

  useEffect(() => {
    imageOpacity.value = withTiming(1, {
      duration: motion.duration.mediaPlayer.matchViewBackground,
      easing: motion.easing.mediaPlayer.matchViewBackground,
    });
  }, []);

  return (
    <View style={style}>
      <Animated.View style={[style, { opacity: imageOpacity }]}>
        <Svg viewBox={`0 0 ${w} ${containerHeight}`} style={style}>
          <G clipPath="url(#homeShape)">
            <Path fill="url(#homeGradient)" d={`M0 0L${w} 0L${w} ${containerHeight}L0 ${containerHeight}`} />
          </G>
          <G clipPath="url(#awayShape)">
            <Path fill="url(#awayGradient)" d={`M0 0L0 ${containerHeight}L${w} ${containerHeight}L${w} 0`} />
          </G>
          <Defs>
            <LinearGradient id="homeGradient" x1={w * 0.8} y1={top} x2={w * 0.1} y2={containerHeight} gradientUnits="userSpaceOnUse">
              {home.colors.background.map((color, index, { length }) => (
                <Stop key={`matchView-home-${home}-${index}`} offset={index ? index / length : 0} stopColor={color} />
              ))}
            </LinearGradient>
            <LinearGradient id="awayGradient" x1={w} y1={top + offset} x2={w * 0.2} y2={containerHeight - offset} gradientUnits="userSpaceOnUse">
              {away.colors.background.map((color, index, { length }) => (
                <Stop key={`matchView-away-${away}-${index}`} offset={index ? index / length : 0} stopColor={color} />
              ))}
            </LinearGradient>
            <ClipPath id="homeShape">
              <Path d={shape.home} />
            </ClipPath>
            <ClipPath id="awayShape">
              <Path d={shape.away} />
            </ClipPath>
          </Defs>
        </Svg>
      </Animated.View>

      <View style={[styles.clubContainer, styles.homeClubContainer]}>
        <Name color={home.colors.foreground} delay={homeTextDelay}>
          {homeId}
        </Name>
        <Score color={home.colors.foreground} delay={homeTextDelay}>
          3
        </Score>
      </View>
      <View style={[styles.clubContainer, styles.awayClubContainer]}>
        <Name color={away.colors.foreground} delay={awayTextDelay}>
          {awayId}
        </Name>
        <Score color={away.colors.foreground} delay={awayTextDelay}>
          1
        </Score>
      </View>
    </View>
  );
};

type TextProps = Pick<AnimatedHeadingProps, "children" | "delay"> & {
  color: string;
};

const Score = ({ children, color, delay }: TextProps) => (
  <AnimatedHeading size={15} align="center" containerStyle={styles.headingContainerStyle} style={{ color }} delay={delay}>
    {children}
  </AnimatedHeading>
);

const Name = ({ children, color, delay }: TextProps) => (
  <AnimatedHeading size={12} align="center" containerStyle={styles.headingContainerStyle} style={{ color }} delay={delay}>
    {children}
  </AnimatedHeading>
);

const center = (dimension.page.height - top - bottom) / 2 - 40;

const styles = StyleSheet.create({
  clubContainer: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  homeClubContainer: {
    left: 0,
    right: "50%",
    top,
    bottom: center,
  },
  awayClubContainer: {
    left: "50%",
    right: 0,
    top: center,
    bottom: dimension.mediaPlayer.imageBottomPosition,
    flexDirection: "column-reverse",
  },
  headingContainerStyle: {
    marginBottom: 0,
  },
});
