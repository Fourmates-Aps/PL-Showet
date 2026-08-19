// eslint-disable-next-line no-restricted-imports -- web settings page uses RN primitives directly.
import { Text, View } from "react-native";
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
import { useState } from "react";

const PANEL = "#1C1625";
const BORDER = "rgba(255,255,255,0.08)";

export default function AccountWeb() {
  const { data: profile } = useUserProfile();
  const { avatar, isLoading, pickImage } = useUploadAvatar();
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();
  const [emailSent, setEmailSent] = useState(false);

  /* Separate from the profile form on purpose. Changing the email does not save
     a value — it starts a confirmation flow — so folding it into "Opdater profil"
     would make a birth-year edit reply with "check your inbox". */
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
    <View>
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
  );
}

const styles = StyleSheet.create({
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
