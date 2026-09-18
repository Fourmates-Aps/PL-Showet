import { Stack } from "expo-router";
import { headerPrimary } from "@/constants/headerOptions";

/**
 * Your own player profile.
 *
 * The index no longer shows a navigation header. It used to carry the screen
 * title plus the season picker and a settings shortcut, but with the app's top
 * bar right above it that was two bars stacked — so those two controls moved
 * onto the page itself (see `components/profile/Profile.tsx`).
 *
 * Followers and Følger keep their headers: they are plain lists pushed on top of
 * this screen, and the header is what gets you back out of them.
 */
export default function ProfileLayout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: "#0D0013" } }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="followers" options={{ ...headerPrimary, headerTitle: "Følgere" }} />
      <Stack.Screen name="following" options={{ ...headerPrimary, headerTitle: "Følger" }} />
    </Stack>
  );
}
