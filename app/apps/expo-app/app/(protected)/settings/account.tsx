import { useUpdateUserProfile, useUserProfile } from "@/api/profile";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { UploadAvatar, useUploadAvatar } from "@/components/profile/UploadAvatar";
import { Screen } from "@/components/Screen";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { titleCase } from "@/utils/capitalize";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

export default function Account() {
  const { data: profile } = useUserProfile();
  const { avatar, isLoading, pickImage } = useUploadAvatar();
  const { mutateAsync: updateUserProfile } = useUpdateUserProfile();

  const form = useForm({
    config: {
      autoFocusNext: false,
    },
    inputs: [
      {
        type: "name",
        required: true,
        name: "name",
        initialValue: titleCase(profile?.full_name ?? ""),
      },
      {
        type: "numeric",
        required: true,
        name: "birth_year",
        initialValue: `${profile?.birth_year ?? ""}`,
      },
      {
        type: "numeric",
        required: true,
        name: "fan_since",
        initialValue: `${profile?.fan_since ?? ""}`,
      },
    ] as const,
    onSubmit: async (values) => {
      try {
        if (!profile?.id) {
          throw new Error("Kunne ikke hente profil");
        }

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

  // useEffect(() => {
  //   const listener = navigation.addListener("beforeRemove", form.handleSubmit);

  //   return () => {
  //     navigation.removeListener("beforeRemove", listener);
  //   };
  // }, [form]);

  return (
    <Screen keyboardShouldPersistTaps="never" variant="modal">
      <View style={styles.center}>
        <UploadAvatar image={avatar} isLoading={isLoading} pickImage={pickImage} />
      </View>

      <Input {...form.field.name} label="Navn" />
      <Input {...form.field.birth_year} label="Fødselsår" placeholder="2000" />
      {/* <Input label="Favorithold" {...form.field.name} /> */}
      <Input {...form.field.fan_since} label="Fan siden" placeholder="2000" />

      <BottomOverlay>
        <Button onPress={form.handleSubmit} loading={isLoading}>
          Opdater
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
  },
});
