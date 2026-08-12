import { PlayerProvider } from "@/components/player/PlayerProvider";
import { Stack } from "expo-router";

/**
 * Web owns a single unified player (audio + video) via `PlayerProvider`, which
 * renders the docked `MiniBar` and full-screen `FullNowPlaying` itself — no
 * per-page player UI needed. Replaces the old `MediaPlayerProvider` +
 * `VideoOverlayProvider` pair (native keeps those; see `_layout.tsx`).
 */
export default function ProtectedLayout() {
  return (
    <PlayerProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="medlemskort" options={{ headerShown: false }} />
        <Stack.Screen name="podcast" options={{ headerShown: false }} />
        <Stack.Screen name="episode/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false, presentation: "modal" }} />
        <Stack.Screen name="member" options={{ headerShown: false, presentation: "fullScreenModal" }} />
        <Stack.Screen name="collection" options={{ headerShown: false, presentation: "modal" }} />
        <Stack.Screen name="profile/[id]" options={{ headerShown: false, presentation: "modal" }} />
        <Stack.Screen name="offboarding" options={{ headerShown: false, presentation: "modal" }} />
      </Stack>
    </PlayerProvider>
  );
}
