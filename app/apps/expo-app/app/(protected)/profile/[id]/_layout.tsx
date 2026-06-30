import { headerPrimary } from "@/constants/headerOptions";
import { Stack } from "expo-router";

export default function ProfileLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="followers" options={{ ...headerPrimary, headerTitle: "Følgere" }} />
      <Stack.Screen name="following" options={{ ...headerPrimary, headerTitle: "Følger" }} />
    </Stack>
  );
}
