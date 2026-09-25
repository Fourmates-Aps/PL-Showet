// eslint-disable-next-line no-restricted-imports -- mirrors the web settings shell, which styles RN primitives directly.
import { Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Stack, usePathname, useRouter } from "expo-router";
import { IconChevronLeft } from "@tabler/icons-react-native";
import { isWeb } from "@/utils/isIOS";
import { useModalTopInset } from "@/utils/useModalTopInset";

/**
 * Settings shell — the native twin of `SettingsSidebarLayout.web.tsx`, which is
 * what `_layout.web.tsx` wraps every settings screen in.
 *
 * The purple `headerPrimary` bars are gone: the site shows one quiet dark back
 * bar for the whole flow, and each screen carries its own heading. The label
 * follows the same rule as the site — "Tilbage til app" on the hub, the hub's
 * name on a sub-screen.
 *
 * Settings is presented as a sheet. On iOS that sheet already starts below the
 * status bar, so it needs no top inset; on Android the same presentation is
 * full-screen and does. Applying it only where it is needed is what makes the
 * bar sit identically on both.
 */

const DARK = "#0E0A16";
const GRAY = "#9CA3AF";

export default function SettingsLayout() {
  const pathname = usePathname();
  const router = useRouter();
  const topInset = useModalTopInset();

  const isIndex = pathname === "/settings" || pathname === "/settings/";
  const backLabel = isIndex ? "Tilbage til app" : "Indstillinger";

  return (
    <View style={styles.page}>
      <View style={[styles.topbar, { paddingTop: topInset + 14 }]}>
        <View style={styles.topbarInner}>
          <Pressable style={styles.back} onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel={backLabel}>
            <IconChevronLeft size={18} color={GRAY} />
            <Text style={styles.backText}>{backLabel}</Text>
          </Pressable>
        </View>
      </View>

      <Stack screenOptions={{ headerShown: false, contentStyle: styles.screen }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="account" />
        <Stack.Screen name="subscription" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="password" />
        <Stack.Screen name="contact" />
        <Stack.Screen name="select-club" />
        {/* Build/runtime diagnostics — there is no web counterpart. */}
        {!isWeb && <Stack.Screen name="about" />}
        {/* Native-only via `podcast-feed.web.tsx`, which redirects on the site. */}
        <Stack.Screen name="podcast-feed" />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  topbar: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
    backgroundColor: DARK,
    paddingBottom: 14,
  },
  topbarInner: {
    paddingHorizontal: 20,
  },
  back: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
  backText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, letterSpacing: 0.2 },
  screen: { backgroundColor: DARK },
});
