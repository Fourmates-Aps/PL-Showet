import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- web club picker uses RN primitives directly.
import { Pressable, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "@/components/Image";
import { ClubName, clubs } from "@/types/club";
import { useUpdateUserProfile, useUserProfile } from "@/api/profile";

const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const BORDER = "rgba(255,255,255,0.08)";

// Clubs with no real crest asset — their `logo` is the app-icon placeholder, so
// render their letters instead of the (wrong) PL Showet lion.
const NO_CREST = new Set<ClubName>(["COV", "HUL"]);

// The favourite-team picker set + display names (as specified by the product owner).
const TEAMS: { code: ClubName; name: string }[] = [
  { code: "ARS", name: "Arsenal" },
  { code: "AVL", name: "Aston Villa" },
  { code: "BOU", name: "Bournemouth" },
  { code: "BRE", name: "Brentford" },
  { code: "BHA", name: "Brighton" },
  { code: "CHE", name: "Chelsea" },
  { code: "COV", name: "Coventry" },
  { code: "CRY", name: "Crystal Palace" },
  { code: "EVE", name: "Everton" },
  { code: "FUL", name: "Fulham" },
  { code: "HUL", name: "Hull" },
  { code: "IPS", name: "Ipswich" },
  { code: "LEE", name: "Leeds" },
  { code: "LIV", name: "Liverpool" },
  { code: "MCI", name: "Man City" },
  { code: "MUN", name: "Man Utd" },
  { code: "NEW", name: "Newcastle" },
  { code: "NFO", name: "Nott Forest" },
  { code: "SUN", name: "Sunderland" },
  { code: "TOT", name: "Tottenham" },
];

const ClubTile = ({
  code,
  name,
  active,
  tileWidth,
  onPress,
}: {
  code: ClubName;
  name: string;
  active: boolean;
  tileWidth: string;
  onPress: () => void;
}) => {
  // Fall back to the club's letters when there's no crest, or the image fails.
  const [failed, setFailed] = useState(false);
  const showLetters = NO_CREST.has(code) || failed;

  const club = clubs[code];
  const gradient = (club.colors.background ?? ["#2D0539", "#1A0028"]) as [string, string, ...string[]];
  const fg = club.colors.foreground ?? GOLD;

  return (
    <Pressable style={[styles.tile, { width: tileWidth as any }]} onPress={onPress}>
      <View style={[styles.crestBox, active && styles.crestBoxActive]}>
        {showLetters ? (
          <>
            <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
            <Text style={[styles.letters, { color: fg }]}>{code}</Text>
          </>
        ) : (
          <Image source={club.logo} style={styles.logo} contentFit="contain" onError={() => setFailed(true)} />
        )}
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
};

/** Favourite-team picker — a box per club (crest + club name in gold beneath).
 * Saves `fan_of` on tap, then calls onSelected. Shared by the settings and
 * onboarding web screens so both look identical. */
export function ClubGrid({ onSelected }: { onSelected?: () => void }) {
  const { width } = useWindowDimensions();
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();
  const { data: profile } = useUserProfile();

  // 4 per row on wider viewports, 3 on phones.
  const tileWidth = width >= 600 ? "23%" : "31%";

  const handlePress = async (code: ClubName) => {
    await updateUserProfile({ fan_of: code });
    onSelected?.();
  };

  return (
    <View style={styles.grid}>
      {TEAMS.map(({ code, name }) => (
        <ClubTile
          key={code}
          code={code}
          name={name}
          active={profile?.fan_of === code}
          tileWidth={tileWidth}
          onPress={() => handlePress(code)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18 },
  tile: { alignItems: "center", gap: 8, _web: { cursor: "pointer" as any } },
  crestBox: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    _web: { transition: "border-color 0.15s ease" as any },
  },
  crestBoxActive: { borderColor: GOLD, borderWidth: 2 },
  logo: { width: "58%", height: "58%" },
  letters: { fontFamily: "GoboldBold", fontSize: 30, letterSpacing: 1, position: "relative" },
  name: { fontFamily: "LatoBold", fontSize: 11.5, letterSpacing: 0.3, color: GOLD, textAlign: "center" },
});
