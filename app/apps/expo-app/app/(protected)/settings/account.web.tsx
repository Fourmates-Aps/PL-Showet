// eslint-disable-next-line no-restricted-imports -- web settings page uses RN primitives directly.
import { View } from "react-native";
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

const PANEL = "#1C1625";
const BORDER = "rgba(255,255,255,0.08)";

export default function AccountWeb() {
  const { data: profile } = useUserProfile();
  const { avatar, isLoading, pickImage } = useUploadAvatar();
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();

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

        await updateUserProfile({
          full_name: values.name.value,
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
      <SettingsPageHeader title="Profil" subtitle="Opdater dit navn, billede og profiloplysninger." />

      <View style={styles.avatarWrap}>
        <UploadAvatar image={avatar} isLoading={isLoading} pickImage={pickImage} />
      </View>

      <View style={styles.card}>
        <Input {...form.field.name} label="Navn" />
        <Input {...form.field.birth_year} label="Fødselsår" placeholder="2000" />
        <Input {...form.field.fan_since} label="Fan siden" placeholder="2000" />
      </View>

      <SettingsSubmit label="Opdater profil" onPress={form.handleSubmit} loading={isLoading} />
    </View>
  );
}

const styles = StyleSheet.create({
  avatarWrap: { alignItems: "center", marginBottom: 24 },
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
