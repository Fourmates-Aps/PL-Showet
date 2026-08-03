import { sendPasswordRecoveryEmail } from "@/auth/sendPasswordRecoveryEmail";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { showToast } from "@/components/Toast";
import { track } from "@/tracking";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { router } from "expo-router";
import { useState } from "react";

function Recover() {
  const { email } = useExtractedLocalSearchParams();
  const [isAwaitingResponse, setIsAwaitingResponse] = useState(false);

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
      if (!form.field.email.valid) return;

      setIsAwaitingResponse(true);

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
      } finally {
        setIsAwaitingResponse(false);
      }
    },
  });

  return (
    <AuthScreen
      action={
        <Button onPress={form.handleSubmit} variant="primary" disabled={!form.field.email.valid} loading={isAwaitingResponse}>
          Send link
        </Button>
      }
    >
      <AuthHeader
        eyebrow="Glemt adgangskode"
        title="Vi hjælper dig ind"
        subtitle="Skriv din email, så sender vi et link til at nulstille din adgangskode."
      />

      <Input {...form.field.email} label="Email" autoFocus={false} />
    </AuthScreen>
  );
}

export default Recover;
