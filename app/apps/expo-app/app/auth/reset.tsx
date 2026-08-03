import { Session } from "@/auth/types";
import { updatePassword } from "@/auth/updatePassword";
import { useSupabaseSignInSuccess } from "@/auth/useSupabaseSignInSuccess";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
// eslint-disable-next-line no-restricted-imports
import { supabase } from "@/supabase/client";
import { useHashParams } from "@/utils/useRouteId";
import { User } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import { StyleSheet } from "react-native-unistyles";

function Reset() {
  const { access_token, refresh_token } = useHashParams();
  const [handleSupabaseSignInSuccess] = useSupabaseSignInSuccess();
  const [isAwaitingResponse, setIsAwaitingResponse] = useState(false);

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
      if (!form.field.password.valid) return;

      setIsAwaitingResponse(true);

      try {
        const session = sessionRef.current;
        const user = userRef.current;

        if (!session || !user) {
          log("Kunne ikke hente bruger", { session, user });
          showToast({ text: "Linket er udløbet. Bed om et nyt.", status: "error" });
          return;
        }

        await updatePassword(credentials);
        await handleSupabaseSignInSuccess(user.id);
      } catch (error) {
        if (!(error instanceof Error)) return;
        showToast({ text: error.message, status: "error" });
      } finally {
        setIsAwaitingResponse(false);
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
    <AuthScreen
      action={
        <Button onPress={form.handleSubmit} variant="primary" disabled={!form.field.password.valid} loading={isAwaitingResponse}>
          Nulstil adgangskode
        </Button>
      }
    >
      <AuthHeader eyebrow="Ny adgangskode" title="Vælg en ny adgangskode" subtitle="Mindst 8 tegn med både bogstaver og tal." />

      <Input {...form.field.email} style={styles.hidden} />
      <Input {...form.field.password} label="Adgangskode" />
    </AuthScreen>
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
