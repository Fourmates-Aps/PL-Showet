// eslint-disable-next-line no-restricted-imports -- mirrors the site's screens, which style RN primitives directly.
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Redirect, router } from "expo-router";
import { IconArrowLeft, IconChevronRight, IconSettings } from "@tabler/icons-react-native";
import { useUserProfile, useUserProfileId } from "@/api/profile";
import { MembershipCard } from "@/components/member/MembershipCard";
import { isMember } from "@/utils/isMember";

/**
 * Web membership-card screen. Re-themed off the app's older purple design-system
 * (Screen/Button) onto the current near-black + gold brand — matching the native
 * twin (`medlemskort.native.tsx`) exactly. The membership card, the member guard
 * and both destinations are unchanged.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

const goBack = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function MembershipCardScreen() {
  const userId = useUserProfileId();
  const { data: profile, isLoading } = useUserProfile();

  if (!userId || isLoading || !profile) {
    return (
      <View style={[styles.page, styles.center]}>
        <ActivityIndicator color={GOLD} />
      </View>
    );
  }

  if (!isMember(profile)) {
    return <Redirect href="/member" />;
  }

  return (
    <View style={styles.page}>
      <View style={styles.topbar}>
        <Pressable onPress={goBack} hitSlop={12} style={styles.back} accessibilityRole="button" accessibilityLabel="Tilbage">
          <IconArrowLeft size={20} color={GRAY} />
        </Pressable>
        <Text style={styles.topbarTitle}>DIT MEDLEMSKORT</Text>
        <View style={styles.back} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MembershipCard profile={profile} />

        <View style={styles.actions}>
          <Pressable style={styles.primary} onPress={() => router.push("/rabatkoder")} accessibilityRole="button">
            <Text style={styles.primaryText}>Fordele & rabatkoder</Text>
            <IconChevronRight size={16} color={DARK} />
          </Pressable>

          <Pressable style={styles.ghost} onPress={() => router.push("/settings")} accessibilityRole="button">
            <IconSettings size={16} color={CLOUD} />
            <Text style={styles.ghostText}>Indstillinger</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  center: { alignItems: "center", justifyContent: "center" },

  topbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  topbarTitle: {
    fontFamily: "Anton",
    fontSize: 18,
    letterSpacing: 1,
    color: CLOUD,
    textTransform: "uppercase",
  },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },

  content: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 48,
    gap: 32,
  },
  actions: { width: "100%", maxWidth: 420, gap: 12 },
  primary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 15,
    _web: { cursor: "pointer" as never },
  },
  primaryText: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },
  ghost: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 15,
    _web: { cursor: "pointer" as never },
  },
  ghostText: { fontFamily: "InterSemiBold", fontSize: 14, color: CLOUD, letterSpacing: 0.3 },
});
