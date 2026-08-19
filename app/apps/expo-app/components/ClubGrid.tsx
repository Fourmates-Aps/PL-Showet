// eslint-disable-next-line no-restricted-imports -- web club picker uses RN primitives directly.
import { DimensionValue, Pressable, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { LinearGradient } from "expo-linear-gradient";
import { ClubName, clubs } from "@/types/club";
import { useUpdateUserProfile, useUserProfile } from "@/api/profile";

const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const PANEL = "#1C1625";
const BORDER = "rgba(255,255,255,0.08)";

/* unistyles types `_web` for React Native style keys only, so CSS-only
   properties need a cast. Done once here rather than at every call site. */
const webInteractive = { cursor: "pointer", transition: "border-color 0.15s ease" } as never;

interface Team {
  code: ClubName;
  name: string;
}

// Display names are the product owner's, not the ones in the clubs map — e.g.
// "Man Utd" rather than "Man United", "Nott Forest" rather than "Nottingham
// Forest" — so they are listed explicitly rather than derived.
const PREMIER_LEAGUE: Team[] = [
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

/* The Championship clubs the app actually knows about. `fan_of` is a database
   enum, so only clubs in that enum can be stored — these nine are what it holds.
   The other ~15 real Championship sides (QPR, Millwall, Norwich, Cardiff …) are
   absent by omission, not by choice: adding one means a migration plus brand
   colours. Anyone supporting those picks "Intet hold" for now. */
const CHAMPIONSHIP: Team[] = [
  { code: "BUR", name: "Burnley" },
  { code: "LEI", name: "Leicester" },
  { code: "LUT", name: "Luton" },
  { code: "SHU", name: "Sheffield Utd" },
  { code: "SOU", name: "Southampton" },
  { code: "STO", name: "Stoke" },
  { code: "WAT", name: "Watford" },
  { code: "WHU", name: "West Ham" },
  { code: "WOL", name: "Wolves" },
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
  tileWidth: DimensionValue;
  onPress: () => void;
}) => {
  // Every club is shown by its brand colours (gradient + code) rather than a
  // crest — several clubs have no real badge asset, so this keeps the picker
  // consistent (the treatment we already used for Coventry & Hull).
  const club = clubs[code];
  const gradient = (club.colors.background ?? ["#2D0539", "#1A0028"]) as [string, string, ...string[]];
  const fg = club.colors.foreground ?? GOLD;

  return (
    <Pressable
      style={[styles.tile, { width: tileWidth }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`Vælg ${name} som favorithold`}
    >
      <View style={[styles.crestBox, active && styles.crestBoxActive]}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
        <Text style={[styles.letters, { color: fg }]}>{code}</Text>
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
};

const Section = ({
  title,
  teams,
  selected,
  tileWidth,
  onSelect,
}: {
  title: string;
  teams: Team[];
  selected?: ClubName | null;
  tileWidth: DimensionValue;
  onSelect: (code: ClubName) => void;
}) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.grid}>
      {teams.map(({ code, name }) => (
        <ClubTile key={code} code={code} name={name} active={selected === code} tileWidth={tileWidth} onPress={() => onSelect(code)} />
      ))}
    </View>
  </View>
);

/** Favourite-team picker — a box per club (brand colours + club name in gold
 * beneath), grouped by league, with an explicit "no team" choice at the top.
 * Saves `fan_of` on tap, then calls onSelected. Shared by the settings and
 * onboarding web screens so both look identical. */
export function ClubGrid({ onSelected }: { onSelected?: () => void }) {
  const { width } = useWindowDimensions();
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();
  const { data: profile } = useUserProfile();

  // 4 per row on wider viewports, 3 on phones.
  const tileWidth: DimensionValue = width >= 600 ? "23%" : "31%";
  const hasNoTeam = !profile?.fan_of;

  const handlePress = async (code: ClubName) => {
    await updateUserProfile({ fan_of: code });
    onSelected?.();
  };

  // Supporting nobody in particular is a real answer, not an empty state — and
  // it is the only honest option for fans of a club the app doesn't list yet.
  const handleNoTeam = async () => {
    await updateUserProfile({ fan_of: null });
    onSelected?.();
  };

  return (
    <View>
      <Pressable
        style={[styles.noTeam, hasNoTeam && styles.noTeamActive]}
        onPress={handleNoTeam}
        accessibilityRole="button"
        accessibilityState={{ selected: hasNoTeam }}
      >
        <View style={styles.noTeamText}>
          <Text style={styles.noTeamTitle}>Intet hold</Text>
          <Text style={styles.noTeamSubtitle}>Jeg holder ikke med et bestemt hold</Text>
        </View>
        {hasNoTeam && <Text style={styles.noTeamCheck}>✓</Text>}
      </Pressable>

      <Section title="Premier League" teams={PREMIER_LEAGUE} selected={profile?.fan_of} tileWidth={tileWidth} onSelect={handlePress} />
      <Section title="Championship" teams={CHAMPIONSHIP} selected={profile?.fan_of} tileWidth={tileWidth} onSelect={handlePress} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 28 },
  sectionTitle: {
    fontFamily: "InterBold",
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: GRAY,
    marginBottom: 14,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 18 },
  tile: { alignItems: "center", gap: 8, _web: webInteractive },
  crestBox: {
    width: "100%",
    aspectRatio: 1,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    _web: webInteractive,
  },
  crestBoxActive: { borderColor: GOLD, borderWidth: 2 },
  letters: { fontFamily: "Anton", fontSize: 30, letterSpacing: 1, position: "relative" },
  name: { fontFamily: "InterSemiBold", fontSize: 11.5, letterSpacing: 0.3, color: GOLD, textAlign: "center" },

  noTeam: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 16,
    marginBottom: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: PANEL,
    _web: webInteractive,
  },
  noTeamActive: { borderColor: GOLD, borderWidth: 2 },
  noTeamText: { flexShrink: 1, gap: 2 },
  noTeamTitle: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD },
  noTeamSubtitle: { fontFamily: "Inter", fontSize: 12, color: GRAY },
  noTeamCheck: { fontFamily: "InterBold", fontSize: 16, color: GOLD },
});
