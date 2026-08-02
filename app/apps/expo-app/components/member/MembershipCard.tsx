import { Image } from "expo-image";
import { View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Path, Text as SvgText, TextPath } from "react-native-svg";
import QRCode from "react-native-qrcode-svg";
import { StyleSheet } from "react-native-unistyles";
import { Text } from "@/components/text/Text";
import { Profile } from "@/types/Profile";
import { getClub } from "@/utils/getClub";

/** Brand gradient for the card face (deep purple → hot pink). */
const CARD_GRADIENT = ["#2D0539", "#8E1E5B", "#FF3B5C"] as const;

const RING = 172;
const AVATAR = 118;
const RING_CENTER = RING / 2;
const RING_RADIUS = RING_CENTER - 11;
// A full-circle path for the curved membership text to sit on.
const RING_PATH = `M ${RING_CENTER - RING_RADIUS},${RING_CENTER} a ${RING_RADIUS},${RING_RADIUS} 0 1,1 ${RING_RADIUS * 2},0 a ${RING_RADIUS},${RING_RADIUS} 0 1,1 ${-RING_RADIUS * 2},0`;
const RING_LABEL = "MEDLEM AF PL KLUBBEN   ·   ".repeat(3);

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
 * Digital PL Klubben membership card. Brand-gradient face with the member's
 * photo ringed by curved "MEDLEM AF PL KLUBBEN" text, their name and club, and a
 * scannable QR encoding the member id on a white panel. Renders on native + web
 * (react-native-svg + expo-linear-gradient).
 */
export const MembershipCard = ({ profile }: MembershipCardProps) => {
  const name = profile.full_name || profile.public_name || "Medlem";
  const club = profile.fan_of ? getClub(profile.fan_of).longName : null;
  const memberSince = profile.created_at ? new Date(profile.created_at).getFullYear() : null;

  return (
    <View style={styles.card}>
      <LinearGradient colors={CARD_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.face}>
        <View style={styles.ringWrap}>
          <Svg width={RING} height={RING} style={styles.ring}>
            <Defs>
              <Path id="membership-ring" d={RING_PATH} />
            </Defs>
            <SvgText fill="rgba(255,255,255,0.92)" fontSize={11} fontFamily="InterBold">
              <TextPath href="#membership-ring" startOffset="0">
                {RING_LABEL}
              </TextPath>
            </SvgText>
          </Svg>

          {profile.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatar} contentFit="cover" transition={200} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.initials}>{initialsOf(name)}</Text>
            </View>
          )}
        </View>

        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        {!!club && (
          <Text style={styles.club} numberOfLines={1}>
            Afdeling: {club}
          </Text>
        )}
      </LinearGradient>

      <View style={styles.strip}>
        <Text style={styles.stripText}>OFFICIELT MEDLEM AF PL KLUBBEN</Text>
      </View>

      <View style={styles.qrPanel}>
        <QRCode value={profile.id} size={150} color="#0D0013" backgroundColor="#FFFFFF" />
        {!!memberSince && <Text style={styles.since}>MEDLEM SIDEN {memberSince}</Text>}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: "100%",
    maxWidth: 360,
    alignSelf: "center",
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    boxShadow: "0 18px 48px rgba(45,5,57,0.35)",
  },
  face: {
    alignItems: "center",
    paddingTop: 28,
    paddingBottom: 22,
    paddingHorizontal: 20,
  },
  ringWrap: {
    width: RING,
    height: RING,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  ring: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.9)",
    backgroundColor: "#2D0539",
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    fontFamily: "Anton",
    fontSize: 40,
    color: "#FFFFFF",
  },
  name: {
    fontFamily: "Anton",
    fontSize: 24,
    letterSpacing: 0.5,
    color: "#FFFFFF",
    textTransform: "uppercase",
    textAlign: "center",
    marginTop: 4,
  },
  club: {
    fontFamily: "InterMedium",
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
    textAlign: "center",
    marginTop: 4,
  },
  strip: {
    backgroundColor: "#F5D3C4",
    paddingVertical: 7,
    alignItems: "center",
  },
  stripText: {
    fontFamily: "InterBold",
    fontSize: 9,
    letterSpacing: 1.5,
    color: "#8E1E5B",
    textTransform: "uppercase",
  },
  qrPanel: {
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    paddingVertical: 24,
    gap: 12,
  },
  since: {
    fontFamily: "InterBold",
    fontSize: 10,
    letterSpacing: 1.5,
    color: "rgba(13,0,19,0.55)",
    textTransform: "uppercase",
  },
});
