import { useEffect } from "react";
import { Image, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Path, Text as SvgText, TextPath } from "react-native-svg";
import QRCode from "react-native-qrcode-svg";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "@/components/text/Text";
import { clubs } from "@/types/club";
import { Profile } from "@/types/Profile";

/* Same layout as before (400×500, spinning gold seal, centred photo, gold foil
   strip, QR panel) — re-themed from the old purple surface to the app's dark +
   gold dashboard palette, with a faint club-crest watermark and the member
   number added as premium touches. */
const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const CLOUD = "#FAF9FB";

const CARD_GRADIENT = ["#241F30", DARK] as const; // deep charcoal, replacing the old purple
const STRIP_GRADIENT = ["#B8930A", GOLD, "#B8930A"] as const; // gold foil
const QR_DARK = DARK;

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

const memberNumberFor = (id?: string | null) => {
  if (!id) return "#PLS-00000";
  const n = parseInt(id.replace(/-/g, "").slice(-5), 16) % 100000;
  return `#PLS-${String(n).padStart(5, "0")}`;
};

interface MembershipCardProps {
  profile: Profile;
}

/**
 * Digital PL Klubben membership card. Fixed 400×500 layout — a gold badge ring
 * spinning around a static centred photo, a gold foil strip, and a QR panel —
 * themed to the PL Showet app's dark + gold dashboard. The spin pauses under
 * reduced motion. Native + web.
 */
export const MembershipCard = ({ profile }: MembershipCardProps) => {
  const name = profile.full_name || profile.public_name || "Medlem";
  const memberNumber = memberNumberFor(profile.id);
  const fanClub = profile.fan_of ? clubs[profile.fan_of as keyof typeof clubs] : null;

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

      {/* Faint club-crest watermark */}
      {!!fanClub?.logo && <Image source={fanClub.logo} style={styles.watermark} resizeMode="contain" />}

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

      {/* Name + member number */}
      <View style={styles.info} pointerEvents="none">
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.memberNo}>{memberNumber}</Text>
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
    borderColor: "rgba(242,201,76,0.28)",
    backgroundColor: DARK,
    boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
  },
  watermark: {
    position: "absolute",
    top: 214,
    left: 0,
    right: 0,
    alignSelf: "center",
    width: 220,
    height: 220,
    opacity: 0.05,
    zIndex: 1,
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
    backgroundColor: PANEL,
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
  memberNo: {
    fontFamily: "InterBold",
    fontSize: 12,
    letterSpacing: 2.5,
    textAlign: "center",
    color: GOLD,
    marginTop: 8,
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
    color: "rgba(14,10,22,0.78)",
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
