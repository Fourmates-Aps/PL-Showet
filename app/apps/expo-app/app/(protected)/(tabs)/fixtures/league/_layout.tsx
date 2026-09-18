import { Stack } from "expo-router";

/**
 * Venneliga screens.
 *
 * Every screen in this group now carries the website's own heading and "back"
 * link, so the purple `headerPrimary` bar is gone: with the app header above and
 * the Fixtures pills below it, it was the third stacked bar on the screen — and
 * the site shows none of them (`_layout.web.tsx` is `headerShown: false` too).
 *
 * The sub-flows keep their sheet presentation, which is the native reading of
 * the site's "this is a step, not a place". Each one is dismissed by its own
 * back link, or by the usual swipe.
 */
export default function LeaguesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#0E0A16" } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="create" options={{ presentation: "modal" }} />
      <Stack.Screen name="find" options={{ presentation: "modal" }} />
      <Stack.Screen name="join" options={{ presentation: "modal" }} />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
