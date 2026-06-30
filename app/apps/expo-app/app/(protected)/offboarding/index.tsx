import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { track } from "@/tracking";
import { router } from "expo-router";
import { useEffect } from "react";

export default function CancelIntent() {
  useEffect(() => {
    track("SUBSCRIPTION_CANCEL_ATTEMPT", {});
  }, []);

  const handleContinue = () => {
    router.push("/offboarding/reason");
  };

  const handleGoBack = () => {
    router.back();
  };

  return (
    <Screen>
      <Text variant="h3" align="center">
        Er du sikker på, at du vil afmelde dit abonnement?
      </Text>

      <Text variant="body" align="center">
        Du vil fortsat have adgang indtil den nuværende periode slutter.
      </Text>

      <BottomOverlay>
        <Button onPress={handleContinue}>Fortsæt afmelding</Button>

        <PressableText align="center" onPress={handleGoBack}>
          Gå tilbage
        </PressableText>
      </BottomOverlay>
    </Screen>
  );
}
