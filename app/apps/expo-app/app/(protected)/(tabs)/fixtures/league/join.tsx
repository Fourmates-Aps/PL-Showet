import { useJoinFixturesLeague } from "@/api/fixtures";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Input } from "@/components/input/Input";
import { useForm } from "@/components/input/useForm";
import { Screen } from "@/components/Screen";
import { showToast } from "@/components/Toast";
import { useReviewNudging } from "@/utils/useReviewNudging";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { wait } from "@/utils/wait";
import { router, useNavigation } from "expo-router";
import { useLayoutEffect } from "react";

export default function JoinLeague() {
  const navigation = useNavigation();
  const { id, name } = useExtractedLocalSearchParams();
  const { mutateAsync: joinLeague, isPending } = useJoinFixturesLeague();
  const reviewNudging = useReviewNudging();

  useLayoutEffect(() => {
    if (!name) return;

    navigation.setOptions({
      title: name,
    });
  }, [name]);

  const form = useForm({
    inputs: [
      {
        name: "password",
        type: "text",
        required: true,
      },
    ],
    config: {
      autoFocus: true,
      autoFocusDelay: 500,
    },
    onSubmit: (credentials) => handleJoinLeague(credentials.password.value),
  });

  const handleJoinLeague = async (password: string | undefined) => {
    if (!id) {
      showToast({
        text: "Ingen liga fundet",
        status: "error",
      });
      router.dismissAll();
      return;
    }

    if (!password) {
      showToast({
        text: "Du skal indtaste en adgangskode",
        status: "error",
      });
      return;
    }

    try {
      await joinLeague({ id, password });

      router.dismissAll();

      await wait(1000);

      showToast({
        text: name ? `Du er nu medlem af "${name}"` : "Du er nu medlem af ligaen",
        status: "success",
      });

      await wait(500);

      reviewNudging();
    } catch {
      showToast({
        text: "Forkert adgangskode",
        status: "error",
      });
    }
  };

  const placeholder = name ? `Indtast adgangskode til ${name}` : "Indtast adgangskode";

  return (
    <Screen variant="modal" scrollEnabled={false}>
      <Input
        {...form.field.password}
        placeholder={placeholder}
        returnKeyType="go"
        autoComplete="off"
        autoCorrect={false}
        autoCapitalize="none"
      />

      <BottomOverlay>
        <Button onPress={form.handleSubmit} loading={isPending}>
          Join liga
        </Button>
      </BottomOverlay>
    </Screen>
  );
}
