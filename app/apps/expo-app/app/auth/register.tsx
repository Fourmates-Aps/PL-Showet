import { signUpWithEmail } from "@/auth";
import { useSignOut } from "@/auth/signOut";
import { AuthHeader } from "@/components/auth/AuthHeader";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { isEveryFieldValid } from "@/components/input/isEveryFieldValid";
import { useForm } from "@/components/input/useForm";
import { showToast } from "@/components/Toast";
import { track } from "@/tracking";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { router } from "expo-router";
import { useState } from "react";

function Register() {
  const { signOut } = useSignOut();
  const { email } = useExtractedLocalSearchParams();
  const [isAwaitingResponse, setIsAwaitingResponse] = useState(false);

  const form = useForm({
    config: {
      autoFocus: true,
    } as const,
    inputs: [
      {
        type: "name",
        required: true,
        name: "name",
      },
      {
        type: "email-new",
        required: true,
        name: "email",
        initialValue: email,
      },
      {
        type: "password-new",
        required: true,
        name: "password",
      },
      {
        type: "year",
        required: true,
        name: "birth_year",
      },
    ] as const,
    onSubmit: async (credentials) => {
      if (!isEveryFieldValid(form.field)) return;

      setIsAwaitingResponse(true);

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
      } finally {
        setIsAwaitingResponse(false);
      }
    },
  });

  const isSubmitDisabled = !isEveryFieldValid(form.field);

  return (
    <AuthScreen
      action={
        <Button onPress={form.handleSubmit} variant="primary" disabled={isSubmitDisabled} loading={isAwaitingResponse}>
          Opret profil
        </Button>
      }
    >
      <AuthHeader
        eyebrow="Opret profil"
        title="Kom med i klubben"
        subtitle="Få adgang til afsnit, konkurrencer og fællesskabet omkring dit hold."
      />

      <Input {...form.field.name} label="Navn" />
      <Input {...form.field.email} label="Email" />
      <Input {...form.field.password} label="Adgangskode" />
      <Input {...form.field.birth_year} label="Fødselsår" />
    </AuthScreen>
  );
}

export default Register;
