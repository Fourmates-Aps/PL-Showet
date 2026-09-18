import { ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { ClubGrid } from "@/components/ClubGrid";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";

/**
 * Native twin of `settings/select-club.web.tsx`.
 *
 * The picker is the shared `ClubGrid` the site uses — the same tiles, the same
 * `fan_of` write, the same dismiss on select. It replaces the older `SelectClub`
 * list so both platforms show one grid.
 */
export default function SelectClubScreen() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
      <View style={styles.inner}>
        <SettingsPageHeader title="Favorithold" subtitle="Vælg din klub — den farver din profil og dine avatarer." />
        <ClubGrid onSelected={() => router.back()} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#0E0A16" },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 28 },
});
