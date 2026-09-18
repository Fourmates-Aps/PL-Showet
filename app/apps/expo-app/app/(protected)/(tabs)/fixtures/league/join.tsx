import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Bliv medlem screen, which styles RN primitives directly.
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconArrowLeft, IconLock } from "@tabler/icons-react-native";
import { useJoinFixturesLeague } from "@/api/fixtures";
import { showToast } from "@/components/Toast";
import { useReviewNudging } from "@/utils/useReviewNudging";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { wait } from "@/utils/wait";

/**
 * Native twin of `fixtures/league/join.web.tsx`. The join call, the toasts, the
 * `dismissAll` and the App Store review prompt afterwards are all unchanged —
 * only the form around them is the site's card instead of the app's `Input` and
 * `BottomOverlay`. `KeyboardAvoidingView` keeps the button clear of the keyboard
 * in the presented sheet.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

export default function JoinLeague() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const { id, name } = useExtractedLocalSearchParams();
  const { mutateAsync: joinLeague, isPending } = useJoinFixturesLeague();
  const reviewNudging = useReviewNudging();

  const [password, setPassword] = useState("");
  const canSubmit = password.trim().length > 0 && !isPending;

  const handleJoin = async () => {
    if (!id) {
      showToast({ text: "Ingen liga fundet", status: "error" });
      router.dismissAll();
      return;
    }
    if (!canSubmit) {
      showToast({ text: "Du skal indtaste en adgangskode", status: "error" });
      return;
    }

    try {
      await joinLeague({ id, password: password.trim() });
      router.dismissAll();
      await wait(1000);
      showToast({ text: name ? `Du er nu medlem af "${name}"` : "Du er nu medlem af ligaen", status: "success" });
      await wait(500);
      reviewNudging();
    } catch {
      showToast({ text: "Forkert adgangskode", status: "error" });
    }
  };

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.select({ ios: "padding", default: undefined })}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <IconArrowLeft size={16} color={GRAY} />
            <Text style={styles.backText}>Find venneliga</Text>
          </Pressable>

          <View style={styles.card}>
            <View style={styles.iconWrap}>
              <IconLock size={22} color={GOLD} />
            </View>
            <Text style={styles.h1}>{name || "Bliv en del af ligaen"}</Text>
            <Text style={styles.body}>Indtast kodeordet, du har fået af din ven, for at være med i ligaen.</Text>

            <Text style={styles.label}>ADGANGSKODE</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={name ? `Indtast adgangskode til ${name}` : "Indtast adgangskode"}
              placeholderTextColor={GRAY}
              style={styles.input}
              autoFocus
              autoComplete="off"
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="go"
              onSubmitEditing={handleJoin}
            />

            <Pressable style={[styles.submit, !canSubmit && styles.submitDisabled]} onPress={handleJoin} disabled={!canSubmit}>
              <Text style={styles.submitText}>{isPending ? "Tilslutter…" : "Bliv medlem"}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: DARK },
  pageContent: { flexGrow: 1, paddingBottom: 80, paddingTop: 24 },
  inner: { paddingHorizontal: 20 },
  innerDesktop: { paddingHorizontal: 40 },
  back: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 18 },
  backText: { fontFamily: "InterSemiBold", fontSize: 12, color: GRAY, letterSpacing: 0.3 },
  card: { backgroundColor: PANEL, borderWidth: 1, borderColor: BORDER, borderRadius: 18, padding: 26 },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 15,
    backgroundColor: "rgba(242,201,76,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  h1: { fontFamily: "Anton", fontSize: 24, color: CLOUD, marginBottom: 8 },
  body: { fontFamily: "Inter", fontSize: 14, color: GRAY, lineHeight: 22, marginBottom: 24, maxWidth: 420 },
  label: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.2, color: GRAY, marginBottom: 8 },
  input: {
    backgroundColor: DARK,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontFamily: "Inter",
    fontSize: 15,
    color: CLOUD,
    marginBottom: 18,
  },
  submit: {
    backgroundColor: GOLD,
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 6,
  },
  submitDisabled: { opacity: 0.45 },
  submitText: { fontFamily: "InterSemiBold", fontSize: 14, color: DARK, letterSpacing: 0.3 },
});
