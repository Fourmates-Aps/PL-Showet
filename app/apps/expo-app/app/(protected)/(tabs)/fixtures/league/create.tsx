import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Opret venneliga screen, which styles RN primitives directly.
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconArrowLeft, IconUsersPlus } from "@tabler/icons-react-native";
import { useCreateFixturesLeague } from "@/api/fixtures";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { track } from "@/tracking";
import { useIsMember } from "@/utils/useUserProfile";

/**
 * Native twin of `fixtures/league/create.web.tsx`.
 *
 * The form was the app's `useForm` + `Input` + a `BottomOverlay` button; the site
 * lays it out as a single card with its own labels, so this does too. The submit
 * path is unchanged — the same member check, the same two tracking events, the
 * same toasts, and `router.back()` on success.
 *
 * `KeyboardAvoidingView` is the one addition: the screen is presented as a sheet
 * and the keyboard would otherwise cover the submit button on iOS.
 */

const DARK = "#0E0A16";
const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

export default function CreateLeague() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const isMember = useIsMember();
  const { mutateAsync: createLeague, isPending } = useCreateFixturesLeague();

  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  const canSubmit = name.trim().length > 0 && password.trim().length > 0 && !isPending;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    try {
      if (!isMember) throw new Error("Bliv medlem af PL Klubben for at oprette venneligaer");

      await createLeague({ name: name.trim(), password: password.trim() });
      track("FIXTURES_FINALIZE_CREATE_LEAGUE_ATTEMPT", { name, success: true });
      showToast({ text: `"${name.trim()}" er nu oprettet`, status: "success" });
      router.back();
    } catch (error) {
      const message =
        error && typeof error === "object" && "message" in error && typeof error?.message === "string"
          ? error.message
          : "Kunne ikke oprette venneliga";
      track("FIXTURES_FINALIZE_CREATE_LEAGUE_ATTEMPT", { name, success: false, message });
      log(error);
      showToast({ text: "Kunne ikke oprette venneliga med dette navn", status: "error" });
    }
  };

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.select({ ios: "padding", default: undefined })}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <IconArrowLeft size={16} color={GRAY} />
            <Text style={styles.backText}>Venneligaer</Text>
          </Pressable>

          <View style={styles.card}>
            <View style={styles.iconWrap}>
              <IconUsersPlus size={24} color={GOLD} />
            </View>
            <Text style={styles.h1}>Opret venneliga</Text>
            <Text style={styles.body}>Giv ligaen et navn og et kodeord, som du deler med vennerne, så de kan være med.</Text>

            <Text style={styles.label}>NAVN</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Navn på ligaen"
              placeholderTextColor={GRAY}
              style={styles.input}
              maxLength={40}
            />

            <Text style={styles.label}>KODEORD</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Kodeord til ligaen"
              placeholderTextColor={GRAY}
              style={styles.input}
              autoComplete="off"
              autoCorrect={false}
              autoCapitalize="none"
            />

            <Pressable style={[styles.submit, !canSubmit && styles.submitDisabled]} onPress={handleSubmit} disabled={!canSubmit}>
              <Text style={styles.submitText}>{isPending ? "Opretter…" : "Opret venneliga"}</Text>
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
  h1: { fontFamily: "Anton", fontSize: 26, color: CLOUD, marginBottom: 8 },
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
