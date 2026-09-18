import { useEffect } from "react";

import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { useUserProfile } from "@/api/profile";
import { updatePassword } from "@/auth/updatePassword";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { showToast } from "@/components/Toast";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsSubmit } from "@/components/settings/SettingsSubmit";
// eslint-disable-next-line no-restricted-imports
import { supabase } from "@/supabase/client";

/**
 * Native twin of `settings/password.web.tsx`. Same `updatePassword` call, same
 * toast, same dismiss. The near-invisible email field is kept: it tells the
 * password manager which account this new password belongs to, which is what
 * stops it being saved against the wrong login.
 */

const PANEL = "#1C1625";
const BORDER = "rgba(255,255,255,0.08)";

export default function UpdatePasswordScreen() {
  const { isLoading } = useUserProfile();

  const form = useForm({
    config: { autoFocus: false } as const,
    inputs: [
      { type: "email", required: false, name: "email", initialValue: "" },
      { type: "password-new", required: true, name: "password" },
    ] as const,
    onSubmit: async (credentials) => {
      try {
        await updatePassword(credentials);
        showToast({ text: "Adgangskode opdateret", status: "success" });
        router.back();
      } catch (error) {
        if (!(error instanceof Error)) return;
        showToast({ text: error.message, status: "error" });
      }
    },
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      form.field.email.onChangeValue(data.session?.user.email ?? "");
    });
  }, []);

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.select({ ios: "padding", default: undefined })}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <SettingsPageHeader title="Adgangskode" subtitle="Vælg en ny adgangskode til din konto." />

          <View style={styles.card}>
            <Input {...form.field.email} style={styles.hidden} />
            <Input {...form.field.password} label="Ny adgangskode" />
          </View>

          <SettingsSubmit label="Nulstil adgangskode" onPress={form.handleSubmit} loading={isLoading} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#0E0A16" },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 28 },
  card: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  hidden: { height: 1, opacity: 0.001 },
});
