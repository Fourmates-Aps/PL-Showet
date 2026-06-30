import { headerPrimary } from "@/constants/headerOptions";
import { isWeb } from "@/utils/isIOS";
import { Stack } from "expo-router";

export default function SettingsLayout() {
  return (
    <Stack screenOptions={headerPrimary}>
      <Stack.Screen name="index" options={{ headerTitle: "Indstillinger" }} />
      <Stack.Screen name="account" options={{ headerTitle: "Profil" }} />
      <Stack.Screen name="subscription" options={{ headerTitle: "Abonnement" }} />
      <Stack.Screen name="notifications" options={{ headerTitle: "Notifikationer" }} />
      <Stack.Screen name="password" options={{ headerTitle: "Adgangskode" }} />
      <Stack.Screen name="contact" options={{ headerTitle: "Kontakt support" }} />
      <Stack.Screen name="select-club" options={{ headerTitle: "Favorithold" }} />

      {!isWeb && <Stack.Screen name="about" options={{ headerTitle: "Teknisk info" }} />}
    </Stack>
  );
}
