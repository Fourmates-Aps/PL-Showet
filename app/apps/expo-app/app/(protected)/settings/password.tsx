import { useUserProfile } from "@/api/profile";
import { updatePassword } from "@/auth/updatePassword";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { Screen } from "@/components/Screen";
import { showToast } from "@/components/Toast";
/* eslint-disable no-restricted-imports */
import { supabase } from "@/supabase/client";
import { router } from "expo-router";
import { useEffect } from "react";
import { StyleSheet } from "react-native-unistyles";

function UpdatePassword() {
  const { isLoading } = useUserProfile();

  const form = useForm({
    config: {
      autoFocus: false,
    } as const,
    inputs: [
      {
        type: "email",
        required: false,
        name: "email",
        initialValue: "",
      },
      {
        type: "password-new",
        required: true,
        name: "password",
      },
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
    <Screen keyboardShouldPersistTaps="handled" variant="modal">
      <Input {...form.field.email} style={styles.hidden} />
      <Input {...form.field.password} label="Ny adgangskode" />

      <BottomOverlay>
        <Button onPress={form.handleSubmit} variant="primary" loading={isLoading}>
          Nulstil
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hidden: {
    height: 1,
    opacity: 0.001,
  },
});

export default UpdatePassword;
