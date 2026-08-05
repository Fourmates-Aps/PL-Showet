// eslint-disable-next-line no-restricted-imports -- web settings page uses RN primitives directly.
import { Pressable, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { Image } from "@/components/Image";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { ClubName, clubs as clubsObject } from "@/types/club";
import { objectEntries } from "@/utils/objectEntries";
import { useUpdateUserProfile } from "@/api/profile";

const PANEL = "#1C1625";
const BORDER = "rgba(255,255,255,0.08)";

const clubs = objectEntries(clubsObject);

export default function SelectClubWeb() {
  const { width } = useWindowDimensions();
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();

  // 4 tiles per row on wider viewports, 3 on phones. Tiles stay square via aspectRatio.
  const tileWidth = width >= 600 ? "23.5%" : "31.5%";

  const handlePress = async (fan_of: ClubName) => {
    await updateUserProfile({ fan_of });
    router.back();
  };

  return (
    <View>
      <SettingsPageHeader title="Favorithold" subtitle="Vælg din Premier League-klub — den farver din profil og dine avatarer." />

      <View style={styles.grid}>
        {clubs.map(([shortName, club]) => (
          <Pressable key={shortName} style={[styles.tile, { width: tileWidth }]} onPress={() => handlePress(shortName)}>
            <Image source={club.logo} style={styles.logo} contentFit="contain" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  tile: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    _web: { cursor: "pointer" as any },
  },
  logo: { width: "58%", height: "58%" },
});
