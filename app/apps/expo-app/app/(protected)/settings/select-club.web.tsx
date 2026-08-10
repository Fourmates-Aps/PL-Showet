// eslint-disable-next-line no-restricted-imports -- web settings page uses RN primitives directly.
import { View } from "react-native";
import { router } from "expo-router";
import { ClubGrid } from "@/components/ClubGrid";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";

export default function SelectClubWeb() {
  return (
    <View>
      <SettingsPageHeader title="Favorithold" subtitle="Vælg din klub — den farver din profil og dine avatarer." />
      <ClubGrid onSelected={() => router.back()} />
    </View>
  );
}
