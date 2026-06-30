import { BottomOverlay } from "@/components/BottomOverlay";
import { Button } from "@/components/Button";
import { RadioGroup } from "@/components/radioGroup/RadioGroup";
import { RadioGroupElement, RadioGroupVariant } from "@/components/radioGroup/types";
import { Screen } from "@/components/Screen";
import { Text } from "@/components/text/Text";
import { PressableText } from "@/components/text/PressableText";
import { track } from "@/tracking";
import { shuffle } from "@/utils/shuffle";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet } from "react-native-unistyles";

const CANCELLATION_REASONS = [
  { value: "too_expensive", title: "Det er for dyrt" },
  { value: "no_need", title: "Jeg har ikke længere behovet" },
  { value: "missing_features", title: "Jeg mangler funktioner" },
  { value: "technical_issues", title: "Jeg har haft tekniske problemer" },
] as const;

const OTHER_REASON = { value: "other", title: "Andet" };

export type CancellationReason = (typeof CANCELLATION_REASONS)[number]["value"] | "other";

const ITEMS = [...shuffle([...CANCELLATION_REASONS]), OTHER_REASON] as RadioGroupElement<CancellationReason, RadioGroupVariant.Vertical>[];
const ITEMS_REQUIRING_EXPLANATION: CancellationReason[] = ["missing_features", "technical_issues", "other"];

export default function CancelReason() {
  const [selectedReason, setSelectedReason] = useState<CancellationReason | undefined>();

  const handleContinue = () => {
    if (selectedReason) {
      track("SUBSCRIPTION_CANCEL_SELECT_REASON", { reason: selectedReason });
    }

    if (selectedReason && ITEMS_REQUIRING_EXPLANATION.includes(selectedReason)) {
      router.push({ pathname: "/offboarding/explain", params: { reason: selectedReason } });
    } else {
      router.push("/offboarding/confirm");
    }
  };

  const handleSkip = () => {
    track("SUBSCRIPTION_CANCEL_SELECT_REASON", { reason: "skipped" });
    router.push("/offboarding/confirm");
  };

  return (
    <Screen>
      <Text variant="h3" align="center">
        Hvad er grunden til, at du stopper?
      </Text>

      <Text variant="body" align="center">
        Dit svar hjælper os med at forbedre produktet. Det er helt frivilligt.
      </Text>

      <RadioGroup
        items={ITEMS}
        value={selectedReason}
        variant={RadioGroupVariant.Vertical}
        onSelect={setSelectedReason}
        containerStyle={styles.radioGroup}
      />

      <BottomOverlay>
        <Button onPress={handleContinue}>Fortsæt</Button>

        <PressableText align="center" onPress={handleSkip}>
          Spring over
        </PressableText>
      </BottomOverlay>
    </Screen>
  );
}

const styles = StyleSheet.create((theme) => ({
  radioGroup: {
    marginTop: theme.spacing.core[50],
  },
}));
