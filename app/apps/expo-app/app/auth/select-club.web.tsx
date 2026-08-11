// eslint-disable-next-line no-restricted-imports -- web onboarding screen uses RN primitives directly.
import { Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { ClubGrid } from "@/components/ClubGrid";

const DARK = "#0E0A16";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";

const next = () => router.navigate("/auth/upload-photo");

export default function SelectClubOnboardingWeb() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.pageContent}>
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
  pageContent: { flexGrow: 1, paddingVertical: 40, paddingHorizontal: 20 },
  inner: { _web: { maxWidth: 720, marginHorizontal: "auto" as any, width: "100%" } },
  innerDesktop: {},
  eyebrow: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.5, color: GOLD, marginBottom: 8 },
  h1: { fontFamily: "Anton", fontSize: 30, color: CLOUD, marginBottom: 8 },
  subtitle: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 28, maxWidth: 460 },
  skip: { alignSelf: "center", marginTop: 28, paddingVertical: 10, paddingHorizontal: 16, _web: { cursor: "pointer" as any } },
  skipText: { fontFamily: "InterSemiBold", fontSize: 13, color: GRAY, textDecorationLine: "underline" },
});
