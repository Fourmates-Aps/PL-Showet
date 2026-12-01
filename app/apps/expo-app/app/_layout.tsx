import { useEffect } from "react";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { BaseProvider } from "@/components/providers/BaseProvider";
import { UpdateRequired } from "@/components/UpdateRequired";
import { defaultTheme } from "@/constants/headerOptions";
import { useSelector } from "@/redux";
import { userSelectors } from "@/redux/user.slice";
import { imports } from "@/theme/font/family";
import { useConfig } from "@/utils/useConfig";
import { useClubs } from "@/api/clubs";
import { ThemeProvider } from "@react-navigation/native";
import Constants from "expo-constants";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "react-native";
import semver from "semver";
import "react-native-reanimated";
import * as Sentry from "@sentry/react-native";
import { useNotificationObserver } from "@/utils/useNotificationObserver";
import { useNotificationsLaunchPrompt } from "@/utils/useNotificationsLaunchPrompt";
import { useBuildVersionReload } from "@/utils/useBuildVersionReload";
import { isWeb } from "@/utils/isIOS";
import { PublicPlayerProvider } from "@/components/landing/PublicPlayerProvider";

Sentry.init({
  dsn: "https://5659c8a52328b76e04a2f0d21ee65766@o4509742564704256.ingest.de.sentry.io/4509742565752912",

  // Adds more context data to events (IP address, cookies, user, etc.)
  // For more information, visit: https://docs.sentry.io/platforms/react-native/data-management/data-collected/
  sendDefaultPii: true,

  // uncomment the line below to enable Spotlight (https://spotlightjs.com)
  // spotlight: __DEV__,

  enabled: !__DEV__,
});

export default Sentry.wrap(function RootLayout() {
  const [isReady] = useFonts(imports);

  if (!isReady) return null;

  return (
    <BaseProvider>
      <AuthProvider>
        <ThemeProvider value={defaultTheme}>
          <StatusBar barStyle="light-content" animated translucent />
          <Layout />
        </ThemeProvider>
      </AuthProvider>
    </BaseProvider>
  );
});

const Layout = () => {
  useNotificationObserver();

  /* Ask for push permission on first launch. Without this nothing ever asked,
     so no device registered a token and no notification could arrive. */
  useNotificationsLaunchPrompt();

  /* Clubs are admin-managed rows now, not a hardcoded map. Loading them once
     here primes the cache that `getClub` reads synchronously, so every fixture
     row, league table and badge below can keep asking for colours mid-render
     without awaiting anything. Until it lands they fall back to the colours
     bundled with this build, so nothing waits and nothing flashes empty. */
  useClubs();
  // Web: reload once when a newer build is deployed (stale-cache safety net).
  useBuildVersionReload();

  // Single-playback invariant (web): only one audible media element at a time.
  // The app runs several independent players (the global audio bar, VideoPlayer
  // inline + overlay, the public inline player, the landing player); none pauses
  // the others on its own, so without this two podcasts/videos could play at
  // once. This capture-phase `play` listener pauses every OTHER non-muted media
  // element whenever an audible one starts. Muted autoplay previews are ignored
  // so they never stop real playback. No-ops on native (no `document`).
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onPlay = (e: Event) => {
      const target = e.target;
      if (!(target instanceof HTMLMediaElement) || target.muted) return;
      document.querySelectorAll("audio, video").forEach((node) => {
        const el = node as HTMLMediaElement;
        if (el !== target && !el.paused && !el.muted) el.pause();
      });
    };
    document.addEventListener("play", onPlay, true);
    return () => document.removeEventListener("play", onPlay, true);
  }, []);

  const isSignedIn = useSelector(userSelectors.selectIsSignedIn);
  const didCompleteOnboarding = useSelector(userSelectors.selectDidCompleteOnboarding);
  const { minimumRequiredVersion } = useConfig();
  const shouldDisplayProtectedRoutes = isSignedIn && didCompleteOnboarding;

  const version = Constants.expoConfig?.version ?? "0.0.0";
  // The forced-update gate only makes sense on the native apps (App Store / Play
  // Store). On web there's nothing to "update", so never block web routes with it.
  const shouldDisplayUpdateRequired = !isWeb && minimumRequiredVersion && semver.gt(minimumRequiredVersion, version);

  if (shouldDisplayUpdateRequired) {
    return <UpdateRequired />;
  }

  return (
    <PublicPlayerProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={shouldDisplayProtectedRoutes}>
          <Stack.Screen name="(protected)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!shouldDisplayProtectedRoutes}>
          <Stack.Screen name="welcome" />
          <Stack.Screen name="oplev-rejser" />
          <Stack.Screen name="oplev-fixtures" />
          <Stack.Screen name="oplev-podcasts" />
          <Stack.Screen name="priser" />
          <Stack.Screen name="om-pl-showet" />
          {/* Native keeps the sheet-style modal; web uses a full-page card so the
              auth flow is a full-bleed branded page (no gray modal scrim). */}
          <Stack.Screen name="auth" options={{ presentation: isWeb ? "card" : "modal" }} />
        </Stack.Protected>
        {/* Shared: /hairplant is public (enter without login) AND available to
            members — so it lives outside both auth guards. The page itself shows
            the public "log in to vote" state when signed out and the full page
            when signed in; the vote subroute stays under (protected). */}
        <Stack.Screen name="hairplant" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" />
        {/* <Stack.Screen name="(tabs)" options={{ headerShown: false }} /> */}
        {/* <Stack.Screen name="podcast" options={{ presentation: "modal", headerShown: false }} /> */}
      </Stack>
    </PublicPlayerProvider>
  );
};
