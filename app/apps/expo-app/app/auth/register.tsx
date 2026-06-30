import { signUpWithEmail } from "@/auth";
import { useSignOut } from "@/auth/signOut";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { track } from "@/tracking";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { router } from "expo-router";

function Register() {
  const { signOut } = useSignOut();
  const { email } = useExtractedLocalSearchParams();

  const form = useForm({
    config: {
      autoFocus: true,
    } as const,
    inputs: [
      {
        type: "email-new",
        required: true,
        name: "email",
        initialValue: email,
      },
      {
        type: "name",
        required: true,
        name: "name",
      },
      {
        type: "password-new",
        required: true,
        name: "password",
      },
      {
        type: "numeric",
        required: true,
        name: "birth_year",
      },
    ] as const,
    onSubmit: async (credentials) => {
      try {
        await signUpWithEmail(credentials);

        router.replace("/auth/select-club");
      } catch (error) {
        if (!(error instanceof Error)) {
          return;
        }

        track("AUTH_SIGNUP_ATTEMPT", {
          success: false,
          method: "email",
          error: error.message,
        });

        showToast({ text: error.message, status: "error" });
        signOut();
      }
    },
  });

  return (
    <Screen variant="modal">
      <Text variant="smallTitle">Opret bruger</Text>

      <Input {...form.field.name} label="Navn" />
      <Input {...form.field.email} label="Email" />
      <Input {...form.field.password} label="Password" />
      <Input {...form.field.birth_year} label="Fødselsår" />

      <BottomOverlay>
        <Button onPress={form.handleSubmit} variant="primary">
          Kom i gang
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

export default Register;
