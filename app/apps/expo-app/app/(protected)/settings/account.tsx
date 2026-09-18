import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- mirrors the web Profil screen, which styles RN primitives directly.
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { useUpdateUserProfile, useUserProfile } from "@/api/profile";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { UploadAvatar, useUploadAvatar } from "@/components/profile/UploadAvatar";
import { showToast } from "@/components/Toast";
import { SettingsPageHeader } from "@/components/settings/SettingsPageHeader";
import { SettingsSubmit } from "@/components/settings/SettingsSubmit";
import { log } from "@/logging";
import { titleCase } from "@/utils/capitalize";
import { updateEmail } from "@/auth/updateEmail";

/**
 * Native twin of `settings/account.web.tsx`.
 *
 * Two behaviours come across from the site, and both are changes to what this
 * screen did before — flagged rather than slipped in:
 *
 *   • The name is read-only. The site states it as a product decision ("the name
 *     is fixed after signup") and never sends `full_name`; the app still let it
 *     be edited, so the two disagreed about the same field. It now follows the
 *     site, and the hint points at support.
 *   • Changing your email is possible here, through the same `updateEmail` flow
 *     the site uses. It is a separate form on purpose: it starts a double
 *     confirmation rather than saving a value, so folding it into "Opdater
 *     profil" would answer a birth-year edit with "check your inbox".
 */

const PANEL = "#1C1625";
const BORDER = "rgba(255,255,255,0.08)";

export default function Account() {
  const { data: profile } = useUserProfile();
  const { avatar, isLoading, pickImage } = useUploadAvatar();
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();
  const [emailSent, setEmailSent] = useState(false);

  const emailForm = useForm({
    config: { autoFocus: false } as const,
    inputs: [{ type: "email-new", required: true, name: "email", initialValue: profile?.email ?? "" }] as const,
    onSubmit: async (values) => {
      try {
        await updateEmail(values.email.value);
        setEmailSent(true);
        showToast({ text: "Tjek din indbakke for at bekræfte", status: "success" });
      } catch (error) {
        if (!(error instanceof Error)) return;
        showToast({ text: error.message, status: "error" });
      }
    },
  });

  const form = useForm({
    config: { autoFocusNext: false },
    inputs: [
      { type: "name", required: true, name: "name", initialValue: titleCase(profile?.full_name ?? "") },
      { type: "numeric", required: true, name: "birth_year", initialValue: `${profile?.birth_year ?? ""}` },
      { type: "numeric", required: true, name: "fan_since", initialValue: `${profile?.fan_since ?? ""}` },
    ] as const,
    onSubmit: async (values) => {
      try {
        if (!profile?.id) throw new Error("Kunne ikke hente profil");

        // full_name is deliberately NOT sent: the name is fixed after signup
        // (product decision). Leaving it out means even a tampered-with form
        // value can't change it from here.
        await updateUserProfile({
          birth_year: Number(values.birth_year.value),
          fan_since: Number(values.fan_since.value),
        });

        showToast({ text: "Profil opdateret", status: "success", delay: 500 });
      } catch (error) {
        log(error);
        showToast({ text: "Kunne ikke opdatere profil", status: "error", delay: 500 });
      }
    },
  });

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.select({ ios: "padding", default: undefined })}>
      <ScrollView contentContainerStyle={styles.pageContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <SettingsPageHeader title="Profil" subtitle="Opdater dit billede, din email og dine profiloplysninger." />

          <View style={styles.avatarWrap}>
            <UploadAvatar image={avatar} isLoading={isLoading} pickImage={pickImage} />
          </View>

          <View style={styles.card}>
            {/* Name is read-only. `editable={false}` stops the typing; `disabled`
                makes it look inert rather than merely unresponsive, which is the
                difference between "you can't change this" and "this is broken". */}
            <Input {...form.field.name} label="Navn" editable={false} disabled />
            <Text style={styles.hint}>Dit navn kan ikke ændres. Skriv til support, hvis det er forkert.</Text>

            <Input {...form.field.birth_year} label="Fødselsår" placeholder="2000" />
            <Input {...form.field.fan_since} label="Fan siden" placeholder="2000" />
          </View>

          <SettingsSubmit label="Opdater profil" onPress={form.handleSubmit} loading={isLoading} />

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Email</Text>
            <Input {...emailForm.field.email} label="Email" />
            <Text style={styles.hint}>
              {emailSent
                ? "Vi har sendt et bekræftelseslink til både din nuværende og din nye email. Begge skal bekræftes, før ændringen træder i kraft."
                : "Når du skifter email, sender vi et bekræftelseslink til både din nuværende og din nye adresse. Begge skal bekræftes."}
            </Text>
          </View>

          <SettingsSubmit label="Skift email" onPress={emailForm.handleSubmit} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#0E0A16" },
  pageContent: { flexGrow: 1, paddingBottom: 80 },
  inner: { paddingHorizontal: 20, paddingTop: 28 },
  avatarWrap: { alignItems: "center", marginBottom: 24 },
  cardTitle: { fontFamily: "InterSemiBold", fontSize: 13, color: "#FAF9FB", marginBottom: 8 },
  hint: { fontFamily: "Inter", fontSize: 12, lineHeight: 17, color: "#9CA3AF", marginTop: -2, marginBottom: 6 },
  card: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    gap: 4,
  },
});
