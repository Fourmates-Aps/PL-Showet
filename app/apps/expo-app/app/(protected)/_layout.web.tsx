import { MediaPlayerProvider } from "@/components/mediaPlayer/useMediaPlayer";
import { VideoOverlayProvider } from "@/components/mediaPlayer/videoOverlay/VideoOverlayProvider.web";
import { Stack } from "expo-router";

export default function ProtectedLayout() {
  return (
    <MediaPlayerProvider>
      <VideoOverlayProvider>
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
      </VideoOverlayProvider>
    </MediaPlayerProvider>
  );
}
