import { useCreateFixturesLeague } from "@/api/fixtures";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { Screen } from "@/components/Screen";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { track } from "@/tracking";
import { useIsMember } from "@/utils/useUserProfile";
import { router } from "expo-router";

export default function CreateLeague() {
  const { mutateAsync: createLeague, isPending } = useCreateFixturesLeague();
  const isMember = useIsMember();

  const form = useForm({
    inputs: [
      {
        name: "name",
        type: "text",
        required: true,
      },
      {
        name: "password",
        type: "text",
        required: true,
      },
    ] as const,
    onSubmit: async (values) => {
      const name = values.name.value;
      const password = values.password.value;

      try {
        if (!isMember) {
          throw new Error("Bliv medlem af PL Klubben for at oprette venneligaer");
        }

        await createLeague({ name, password });

        track("FIXTURES_FINALIZE_CREATE_LEAGUE_ATTEMPT", {
          name: values.name,
          success: true,
        });

        showToast({
          text: `"${name}" er nu oprettet`,
          status: "success",
        });

        router.back();
      } catch (error) {
        const message =
          error && typeof error === "object" && "message" in error && typeof error?.message === "string"
            ? error?.message
            : "Kunne ikke oprette venneliga";

        track("FIXTURES_FINALIZE_CREATE_LEAGUE_ATTEMPT", {
          name: values.name,
          success: false,
          message,
        });

        log(error);

        showToast({
          text: "Kunne ikke oprette venneliga med dette navn",
          status: "error",
        });
      }
    },
  });

  return (
    <Screen variant="modal">
      <Input {...form.field.name} placeholder="Navn på ligaen" label="Navn" />
      <Input
        {...form.field.password}
        autoComplete="off"
        autoCorrect={false}
        autoCapitalize="none"
        placeholder="Kodeord til ligaen"
        label="Kodeord"
      />

      <BottomOverlay>
        <Button onPress={form.handleSubmit} loading={isPending}>
          Opret venneliga
        </Button>
      </BottomOverlay>
    </Screen>
  );
}
