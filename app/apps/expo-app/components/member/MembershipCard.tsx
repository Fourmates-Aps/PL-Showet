import { useEffect } from "react";
import { Image, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Path, Text as SvgText, TextPath } from "react-native-svg";
import QRCode from "react-native-qrcode-svg";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "@/components/text/Text";
import { core } from "@/theme/color/core";
import { Profile } from "@/types/Profile";

/* Same layout as the reference card (400×500, spinning seal), but themed to the
   PL Showet app: a deep-purple surface with a gold membership seal + gold foil
   strip, echoing the app's purple/gold palette instead of the reference red. */
const CARD_GRADIENT = [core["purple-900"], core["purple-700"]] as const; // #2D0539 → #56026F
const STRIP_GRADIENT = [core["gold-700"], core["gold-400"], core["gold-700"]] as const; // gold foil
const GOLD = core["gold-400"];
const CLOUD = core["neutral-100"];
const QR_DARK = core["purple-900"];

const SPIN_MS = 10000;

const CARD_W = 400;
const CARD_H = 500;
const BADGE = 190;
const PHOTO = 150;
const BADGE_CENTER = BADGE / 2;
const TEXT_RADIUS = 82;
const TEXT_CIRCUMFERENCE = Math.round(2 * Math.PI * TEXT_RADIUS);
const RING_PATH = `M ${BADGE_CENTER - TEXT_RADIUS},${BADGE_CENTER} a ${TEXT_RADIUS},${TEXT_RADIUS} 0 1,1 ${TEXT_RADIUS * 2},0 a ${TEXT_RADIUS},${TEXT_RADIUS} 0 1,1 ${-TEXT_RADIUS * 2},0`;
const RING_LABEL = "MEDLEM AF PL KLUBBEN · ".repeat(3);

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

interface MembershipCardProps {
  profile: Profile;
}

/**
 * Digital PL Klubben membership card. Keeps the reference card's fixed 400×500
 * layout — a badge ring spinning around a static centred photo, a strip, and a
 * light code panel — but themed to the PL Showet app: deep-purple surface, a gold
 * membership seal (gold ring text + gold photo frame) and a gold foil strip. The
 * spin pauses under reduced motion. Native + web.
 */
export const MembershipCard = ({ profile }: MembershipCardProps) => {
  const name = profile.full_name || profile.public_name || "Medlem";

  const spin = useSharedValue(0);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    spin.value = withRepeat(withTiming(360, { duration: SPIN_MS, easing: Easing.linear }), -1, false);
  }, [reducedMotion, spin]);

  const spinStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));

  return (
    <View style={styles.card}>
      <LinearGradient colors={CARD_GRADIENT} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={styles.bg} />

      {/* Spinning gold seal ring */}
      <View style={styles.badgeWrap} pointerEvents="none">
        <Animated.View style={[styles.badge, spinStyle]}>
          <Svg width={BADGE} height={BADGE}>
            <Defs>
              <Path id="membership-ring" d={RING_PATH} />
            </Defs>
            <SvgText fill={GOLD} fontSize={11} fontFamily="InterBold" textLength={TEXT_CIRCUMFERENCE} lengthAdjust="spacing">
              <TextPath href="#membership-ring" startOffset="0">
                {RING_LABEL}
              </TextPath>
            </SvgText>
          </Svg>
        </Animated.View>
      </View>

      {/* Static centred photo with a gold frame */}
      <View style={styles.photoWrap} pointerEvents="none">
        {profile.avatar_url ? (
          <Image source={{ uri: profile.avatar_url }} style={styles.photo} resizeMode="cover" />
        ) : (
          <View style={[styles.photo, styles.photoFallback]}>
            <Text style={styles.initials}>{initialsOf(name)}</Text>
          </View>
        )}
      </View>

      {/* Name */}
      <View style={styles.info} pointerEvents="none">
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
      </View>

      {/* Gold foil strip */}
      <View style={styles.strip}>
        <LinearGradient colors={STRIP_GRADIENT} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFillObject} />
        <Text style={styles.official}>OFFICIELT MEDLEM AF PL KLUBBEN</Text>
      </View>

      {/* Code panel */}
      <View style={styles.bottomCode}>
        <QRCode value={profile.id} size={96} color={QR_DARK} backgroundColor={CLOUD} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    position: "relative",
    width: "100%",
    maxWidth: CARD_W,
    height: CARD_H,
    alignSelf: "center",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.09)",
    backgroundColor: core["purple-900"],
    boxShadow: "0 20px 52px rgba(13,0,19,0.5)",
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
  },
  badgeWrap: {
    position: "absolute",
    top: 20,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 3,
  },
  badge: {
    width: BADGE,
    height: BADGE,
  },
  photoWrap: {
    position: "absolute",
    top: 40,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 4,
  },
  photo: {
    width: PHOTO,
    height: PHOTO,
    borderRadius: PHOTO / 2,
    borderWidth: 3,
    borderColor: GOLD,
    backgroundColor: core["purple-800"],
  },
  photoFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontFamily: "Anton",
    fontSize: 52,
    color: CLOUD,
  },
  info: {
    // Span the gap between the photo and the strip, centring the name in it.
    position: "absolute",
    top: 200,
    bottom: 162,
    left: 10,
    right: 10,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 4,
  },
  name: {
    fontFamily: "Anton",
    fontSize: 24,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    textAlign: "center",
    color: CLOUD,
  },
  strip: {
    position: "absolute",
    bottom: 140,
    left: 0,
    right: 0,
    height: 22,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  official: {
    fontFamily: "Anton",
    fontSize: 12,
    letterSpacing: 1.2,
    color: "rgba(45,5,57,0.72)",
    textTransform: "uppercase",
  },
  bottomCode: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 140,
    backgroundColor: CLOUD,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
});
