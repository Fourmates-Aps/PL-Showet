import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Icon } from "@/components/icon/Icon";
import { Screen } from "@/components/Screen";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { useResumeLegacySubscription } from "@/api/subscription";
import { spacing } from "@/theme/spacing";
import { track } from "@/tracking";
import { router } from "expo-router";
import { useState } from "react";

export default function CancelSuccess() {
  const [didResume, setDidResume] = useState(false);
  const { mutateAsync: resumeSubscription } = useResumeLegacySubscription();

  const handleBackToApp = () => {
    router.dismissAll();
    router.dismissAll();
  };

  const handleResubscribe = async () => {
    try {
      await resumeSubscription();
      track("SUBSCRIPTION_CANCEL_REVERT", {});
      setDidResume(true);
    } catch (error) {
      showToast({ text: "Der opstod en fejl", status: "error" });
      console.error(error);
    }
  };

  return (
    <Screen>
      <Text variant="h3" align="center">
        {didResume ? "Abonnement genoptaget" : "Abonnement stoppet"}
      </Text>

      <Icon variant="outline" name="CircleCheck" size="xl" style={{ marginBottom: spacing.core[100], alignSelf: "center" }} />

      {!didResume && (
        <>
          <Text align="center" variant="body">
            Der trækkes ikke flere betalinger.
          </Text>

          <Text align="center" color="secondary">
            Du er altid velkommen tilbage.
          </Text>
        </>
      )}

      <BottomOverlay>
        <Button onPress={handleBackToApp}>Tilbage til appen</Button>

        {!didResume && (
          <PressableText align="center" onPress={handleResubscribe}>
            Start abonnement igen
          </PressableText>
        )}
      </BottomOverlay>
    </Screen>
  );
}
