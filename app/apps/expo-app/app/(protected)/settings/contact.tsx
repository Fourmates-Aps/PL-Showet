import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Kontakt support screen, which styles RN primitives directly.
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconCircleCheckFilled } from "@tabler/icons-react-native";
import { Enums } from "auth/supabase/database.types";
import { useUserProfileId } from "@/api/profile";
import { showToast } from "@/components/Toast";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsSubmit } from "@/components/settings/SettingsSubmit";
import { log } from "@/logging";
import { supabase } from "@/supabase/client"; // eslint-disable-line no-restricted-imports

/**
 * Native twin of `settings/contact.web.tsx`.
 *
 * The screen was the shared `ContactForm`; the site lays the same two fields out
 * with its own radio group and text area, so this does too. The submit path is
 * identical — the same `contact-support` function, the same rate-limit message,
 * the same toasts, and `router.back()` on success.
 */

const PANEL = "#1C1625";
const GOLD = "#F2C94C";
const GRAY = "#9CA3AF";
const CLOUD = "#FAF9FB";
const BORDER = "rgba(255,255,255,0.08)";

type SupportType = Enums<"SupportType">;

const OPTIONS: { value: SupportType; title: string }[] = [
  { value: "general", title: "Spørgsmål og feedback til PL Showet" },
  { value: "technical", title: "Tekniske problemer" },
];

export default function Contact() {
  const userId = useUserProfileId();
  const [type, setType] = useState<SupportType>("general");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!userId) {
      showToast({ text: "Du skal være logget ind", status: "error" });
      return;
    }
    if (!message.trim()) {
      showToast({ text: "Skriv venligst en besked", status: "error" });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.functions.invoke("contact-support", {
        body: { message: message.trim(), type },
      });

      if (error) {
        if (error.message.includes("Rate limit")) {
          showToast({ text: "Du kan kun sende 3 beskeder inden for 24 timer", status: "error" });
        } else {
          throw error;
        }
        return;
      }

      showToast({ text: "Besked sendt", status: "success" });
      router.back();
    } catch (error) {
      log(error);
      showToast({ text: "Kunne ikke sende besked", status: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.select({ ios: "padding", default: undefined })}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <SettingsPageHeader title="Kontakt support" subtitle="Skriv til PL Showet-teamet — vi vender tilbage hurtigst muligt." />

          <Text style={styles.label}>HVAD DREJER DET SIG OM?</Text>
          <View style={styles.optionGroup}>
            {OPTIONS.map((opt, i) => {
              const selected = type === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  style={[styles.option, i < OPTIONS.length - 1 && styles.optionDivider]}
                  onPress={() => setType(opt.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  {selected ? <IconCircleCheckFilled size={22} color={GOLD} /> : <View style={styles.radioEmpty} />}
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{opt.title}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>BESKED</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Skriv din besked her…"
            placeholderTextColor={GRAY}
            style={styles.textarea}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />

          <SettingsSubmit label="Send besked" onPress={handleSubmit} loading={isLoading} disabled={!message.trim()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#0E0A16" },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 28 },
  label: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.2, color: GRAY, marginBottom: 10 },
  optionGroup: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 22,
  },
  option: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 16, paddingHorizontal: 16 },
  optionDivider: { borderBottomWidth: 1, borderBottomColor: BORDER },
  radioEmpty: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.25)" },
  optionText: { flex: 1, fontFamily: "Inter", fontSize: 14.5, color: GRAY },
  optionTextSelected: { fontFamily: "InterSemiBold", color: CLOUD },
  textarea: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    padding: 16,
    minHeight: 150,
    fontFamily: "Inter",
    fontSize: 15,
    color: CLOUD,
    marginBottom: 20,
  },
});
