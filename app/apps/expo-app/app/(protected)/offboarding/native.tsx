import { useSubscriptionManagementUrl } from "@/api/subscription";
import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { Screen } from "@/components/Screen";
import { PressableText } from "@/components/text/PressableText";
import { Text } from "@/components/text/Text";
import { showToast } from "@/components/Toast";
import { wait } from "@/utils/wait";
import { router } from "expo-router";
import { Linking, Platform } from "react-native";

const PLATFORM_NAME = Platform.select({ ios: "Apple", default: "Google" });

export default function CancelNative() {
  const { data: managementUrl } = useSubscriptionManagementUrl();

  const handlePressManagement = async () => {
    if (!managementUrl) {
      showToast({
        text: "Det er ikke muligt at justere dit abonnement. Kontakt support.",
        status: "error",
      });
      return;
    }

    Linking.openURL(managementUrl);

    await wait(300);

    handleGoBack();
  };

  const handleGoBack = () => {
    router.dismissAll();
    router.dismissAll();
  };

  return (
    <Screen>
      <Text variant="h3" align="center">
        Du skal afmelde hos {PLATFORM_NAME}
      </Text>

      <Text variant="body">Da du har betalt gennem {PLATFORM_NAME}, skal du også afmelde hos dem.</Text>

      <BottomOverlay>
        <Button onPress={handlePressManagement}>Fortsæt afmelding</Button>

        <PressableText align="center" onPress={handleGoBack}>
          Tilbage til appen
        </PressableText>
      </BottomOverlay>
    </Screen>
  );
}
