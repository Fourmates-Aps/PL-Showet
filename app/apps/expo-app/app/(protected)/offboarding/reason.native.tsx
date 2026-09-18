import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches the site's screens, which style RN primitives directly.
import { Pressable, Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconCircleCheckFilled } from "@tabler/icons-react-native";
import { BORDER, CLOUD, GOLD, GRAY, OffboardingLayout, PANEL } from "@/components/offboarding/OffboardingLayout";
import { track } from "@/tracking";
import { shuffle } from "@/utils/shuffle";

/**
 * Native twin of `offboarding/reason.tsx` — step 2, why you are leaving.
 *
 * The radio group is the site's own option-list styling (as on Kontakt support)
 * in place of the app's purple `RadioGroup`. Everything else is unchanged: the
 * reasons are still shuffled with "Andet" pinned last, the same three reasons
 * still branch to the explain step, and both tracking events fire as before.
 */

const CANCELLATION_REASONS = [
  { value: "too_expensive", title: "Det er for dyrt" },
  { value: "no_need", title: "Jeg har ikke længere behovet" },
  { value: "missing_features", title: "Jeg mangler funktioner" },
  { value: "technical_issues", title: "Jeg har haft tekniske problemer" },
] as const;

const OTHER_REASON = { value: "other" as const, title: "Andet" };

/* Declared here rather than imported from `./reason`: on native that specifier
   resolves back to this file. Same union, same values. */
type CancellationReason = (typeof CANCELLATION_REASONS)[number]["value"] | "other";

const ITEMS: { value: CancellationReason; title: string }[] = [...shuffle([...CANCELLATION_REASONS]), OTHER_REASON];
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
    <OffboardingLayout
      title="Hvad er grunden til, at du stopper?"
      subtitle="Dit svar hjælper os med at forbedre produktet. Det er helt frivilligt."
      primaryLabel="Fortsæt"
      onPrimary={handleContinue}
      secondaryLabel="Spring over"
      onSecondary={handleSkip}
    >
      <View style={styles.group}>
        {ITEMS.map((item, i) => {
          const selected = selectedReason === item.value;
          return (
            <Pressable
              key={item.value}
              style={[styles.option, i < ITEMS.length - 1 && styles.optionDivider]}
              onPress={() => setSelectedReason(item.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              {selected ? <IconCircleCheckFilled size={22} color={GOLD} /> : <View style={styles.radioEmpty} />}
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{item.title}</Text>
            </Pressable>
          );
        })}
      </View>
    </OffboardingLayout>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
  },
  option: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 16, paddingHorizontal: 16 },
  optionDivider: { borderBottomWidth: 1, borderBottomColor: BORDER },
  radioEmpty: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.25)" },
  optionText: { flex: 1, fontFamily: "Inter", fontSize: 14.5, color: GRAY },
  optionTextSelected: { fontFamily: "InterSemiBold", color: CLOUD },
});
