import { AuthProvider } from "@/components/providers/AuthProvider";
import { BaseProvider } from "@/components/providers/BaseProvider";
import { UpdateRequired } from "@/components/UpdateRequired";
import { defaultTheme } from "@/constants/headerOptions";
import { useSelector } from "@/redux";
import { userSelectors } from "@/redux/user.slice";
import { imports } from "@/theme/font/family";
import { useConfig } from "@/utils/useConfig";
import { ThemeProvider } from "@react-navigation/native";
import Constants from "expo-constants";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "react-native";
import semver from "semver";
import "react-native-reanimated";
import * as Sentry from "@sentry/react-native";
import { useNotificationObserver } from "@/utils/useNotificationObserver";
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
  // Web: reload once when a newer build is deployed (stale-cache safety net).
  useBuildVersionReload();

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
        <Stack.Screen name="+not-found" />
        {/* <Stack.Screen name="(tabs)" options={{ headerShown: false }} /> */}
        {/* <Stack.Screen name="podcast" options={{ presentation: "modal", headerShown: false }} /> */}
      </Stack>
    </PublicPlayerProvider>
  );
};
