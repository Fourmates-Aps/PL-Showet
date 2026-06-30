import { headerPrimary } from "@/constants/headerOptions";
import { core } from "@/theme/color/core";
import { Stack } from "expo-router";

export default function ProfileLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          ...headerPrimary,
          headerStyle: { backgroundColor: core["purple-800"] },
          headerShadowVisible: false,
          headerTitle: "Profil",
          headerTitleStyle: { color: `${core["purple-100"]}00` },
        }}
      />
      <Stack.Screen name="followers" options={{ ...headerPrimary, headerTitle: "Følgere" }} />
      <Stack.Screen name="following" options={{ ...headerPrimary, headerTitle: "Følger" }} />
    </Stack>
  );
}
