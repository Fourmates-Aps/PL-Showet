import { sendPasswordRecoveryEmail } from "@/auth/sendPasswordRecoveryEmail";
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

function Recover() {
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
    ] as const,
    onSubmit: async (credentials) => {
      try {
        const { error } = await sendPasswordRecoveryEmail(credentials);

        track("AUTH_RECOVER_ATTEMPT", {
          success: !error,
          method: "email",
        });

        if (error) {
          throw new Error("Der opstod en fejl. Prøv igen.");
        }

        router.push("/auth/check-inbox");
      } catch (error) {
        if (!(error instanceof Error)) return;

        showToast({ text: error.message, status: "error" });
      }
    },
  });

  return (
    <Screen keyboardShouldPersistTaps="handled" variant="modal">
      <Text variant="smallTitle">Gendan adgangskode</Text>

      <Input {...form.field.email} label="Email" autoFocus={false} />

      <BottomOverlay>
        <Button onPress={form.handleSubmit} variant="primary">
          Gendan
        </Button>
      </BottomOverlay>
    </Screen>
  );
}

export default Recover;
