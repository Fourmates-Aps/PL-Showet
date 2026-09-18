// eslint-disable-next-line no-restricted-imports -- mirrors the web onboarding screen, which styles RN primitives directly.
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useModalTopInset } from "@/utils/useModalTopInset";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { ClubGrid } from "@/components/ClubGrid";

/**
 * Native twin of `auth/select-club.web.tsx` — the club step during onboarding.
 *
 * Same heading, same grid (the shared `ClubGrid` the site uses, in place of the
 * older `SelectClub` list), same skip link, and the same next step either way.
 */

const DARK = "#0E0A16";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";

const next = () => router.navigate("/auth/upload-photo");

export default function SelectClubOnboarding() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  /* The auth stack is presented as a sheet; on iOS it already clears the
     status bar. */
  const topInset = useModalTopInset();
  const isDesktop = width >= 900;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[styles.pageContent, { paddingTop: topInset + 40, paddingBottom: insets.bottom + 40 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <Text style={styles.eyebrow}>NÆSTEN INDE</Text>
        <Text style={styles.h1}>Vælg dit hold</Text>
        <Text style={styles.subtitle}>Vi tilpasser klubhuset til dit favorithold.</Text>

        <ClubGrid onSelected={next} />

        <Pressable style={styles.skip} onPress={next}>
          <Text style={styles.skipText}>Fortsæt uden at vælge hold</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingHorizontal: 20 },
  inner: {},
  innerDesktop: {},
  eyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 8 },
  h1: { fontFamily: "Anton", fontSize: 30, color: CLOUD, marginBottom: 8 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 28, maxWidth: 460 },
  skip: { alignSelf: "center", marginTop: 28, paddingVertical: 10, paddingHorizontal: 16 },
  skipText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, textDecorationLine: "underline" },
});
