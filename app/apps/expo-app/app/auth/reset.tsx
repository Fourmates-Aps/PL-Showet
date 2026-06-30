import { Session } from "@/auth/types";
import { updatePassword } from "@/auth/updatePassword";
import { useSupabaseSignInSuccess } from "@/auth/useSupabaseSignInSuccess";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
// eslint-disable-next-line no-restricted-imports
import { supabase } from "@/supabase/client";
import { useHashParams } from "@/utils/useRouteId";
import { User } from "@supabase/supabase-js";
import { useEffect, useRef } from "react";
import { StyleSheet } from "react-native-unistyles";

function Reset() {
  const { access_token, refresh_token } = useHashParams();
  const [handleSupabaseSignInSuccess] = useSupabaseSignInSuccess();

  const sessionRef = useRef<Session | null>(null);
  const userRef = useRef<User | null>(null);

  const form = useForm({
    config: {
      autoFocus: true,
    } as const,
    inputs: [
      {
        type: "email",
        required: false,
        name: "email",
      },
      {
        type: "password-new",
        required: true,
        name: "password",
      },
    ] as const,
    onSubmit: async (credentials) => {
      try {
        const session = sessionRef.current;
        const user = userRef.current;

        if (!session || !user) {
          log("Kunne ikke hente bruger", { session, user });
          return;
        }

        await updatePassword(credentials);
        await handleSupabaseSignInSuccess(user.id);
      } catch (error) {
        if (!(error instanceof Error)) return;
        showToast({ text: error.message, status: "error" });
      }
    },
  });

  useEffect(() => {
    if (access_token && refresh_token) {
      /* User needs to be logged in to reset password */
      supabase.auth.setSession({ access_token, refresh_token }).then(({ data, error }) => {
        if (!data.user || !data.session || error) return;
        sessionRef.current = data.session;
        userRef.current = data.user;

        /* This is to aid the password manager apply the new password */
        form.field.email.onChangeValue(data.user?.email ?? "");
      });
    }
  }, [access_token, refresh_token]);

  return (
    <Screen keyboardShouldPersistTaps="handled" variant="modal">
      <Text variant="smallTitle">Nulstil adgangskode</Text>

      <Input {...form.field.email} style={styles.hidden} />
      <Input {...form.field.password} label="Adgangskode" />

      <BottomOverlay>
        <Button onPress={form.handleSubmit} variant="primary">
          Nulstil
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {},
  hidden: {
    height: 1,
    opacity: 0.001,
  },
});

export default Reset;
