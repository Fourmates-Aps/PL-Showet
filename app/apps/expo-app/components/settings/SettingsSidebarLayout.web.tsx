// eslint-disable-next-line no-restricted-imports -- web dashboard shell uses RN primitives directly.
import { Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { usePathname, useRouter } from "expo-router";
import { IconChevronLeft } from "@tabler/icons-react-native";

const DARK = "#0E0A16";
const GRAY = "#9CA3AF";

/**
 * Web frame for every /settings screen. The old two-column purple mini-sidebar
 * duplicated the app's own left nav and detached the page from the product
 * chrome. This replaces it with a single centred dark column plus a
 * context-aware back bar, so the whole settings flow reads as one calm,
 * professional, mobile-first surface.
 */
export function SettingsSidebarLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const isIndex = pathname === "/settings" || pathname === "/settings/";
  const backLabel = isIndex ? "Tilbage til app" : "Indstillinger";
  const goBack = () => router.push((isIndex ? "/account" : "/settings") as any);

  return (
    <View style={styles.page}>
      <View style={styles.topbar}>
        <View style={styles.topbarInner}>
          <Pressable style={styles.back} onPress={goBack}>
            <IconChevronLeft size={18} color={GRAY} />
            <Text style={styles.backText}>{backLabel}</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.inner}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  topbar: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
    backgroundColor: DARK,
  },
  topbarInner: {
    _web: { maxWidth: 760, marginHorizontal: "auto" as any, width: "100%" },
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  back: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", _web: { cursor: "pointer" as any } },
  backText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, letterSpacing: 0.2 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 80 },
  inner: {
    _web: { maxWidth: 760, marginHorizontal: "auto" as any, width: "100%" },
    paddingHorizontal: 20,
    paddingTop: 28,
  },
});
