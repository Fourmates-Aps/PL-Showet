// eslint-disable-next-line no-restricted-imports -- matches the site's screens, which style RN primitives directly.
import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconAlertSquareRounded } from "@tabler/icons-react-native";
import { useCancelLegacySubscription, useEntitlements } from "@/api/subscription";
import { BORDER, CLOUD, GRAY, OffboardingLayout, PANEL } from "@/components/offboarding/OffboardingLayout";
import { showToast } from "@/components/Toast";
import { hasActiveSubscription } from "@/services/subscription/hasActiveSubscription";
import { log } from "@/logging";
import { track } from "@/tracking";

/**
 * Native twin of `offboarding/confirm.tsx` — step 3, what you lose.
 *
 * The list is the site's card styling in place of the app's purple `List`. The
 * cancellation path is untouched: a store subscription still routes to
 * `/offboarding/native` (Apple and Google require cancelling in the store), a
 * legacy one still calls `useCancelLegacySubscription`, and both tracking events
 * and the double `dismissAll` are as they were.
 */

const ITEMS = [
  "Ingen lodtrækning om trøjer",
  "Ingen lodtrækning om rejser",
  "Ingen Fixtures notifikationer",
  "Ingen ændring af Fixtures-bud frem til kampstart",
  "Du kan ikke se andre brugeres Fixtures-bud",
  "Du kan ikke se andre brugeres Fixtures-stats",
  "Du kan ikke oprette flere venneligaer",
  "Du er ikke sikret den samme pris i fremtiden",
];

const RED = "#F87171";

export default function CancelConfirm() {
  const { data: entitlements } = useEntitlements();
  const hasInAppPurchaseSubscription = hasActiveSubscription(entitlements);
  const { mutateAsync: cancelSubscription, isPending } = useCancelLegacySubscription();

  const handleKeepSubscription = () => {
    track("SUBSCRIPTION_CANCEL_ABORT", {});
    router.dismissAll();
    router.dismissAll();
  };

  const handleConfirm = async () => {
    if (hasInAppPurchaseSubscription) {
      router.push("/offboarding/native");
      return;
    }

    try {
      await cancelSubscription();
      track("SUBSCRIPTION_CANCEL_SUCCESS", {});
      router.push("/offboarding/success");
    } catch (error) {
      showToast({ text: "Der opstod en fejl", status: "error" });
      log(error);
    }
  };

  return (
    <OffboardingLayout
      title="Er du sikker på at du vil afmelde abonnementet?"
      subtitle="Du kan til hver en tid afmelde dit medlemskab. Når du bekræfter, stopper dit abonnement ved udgangen af din nuværende betalingsperiode."
      primaryLabel="Bekræft afmelding"
      onPrimary={handleConfirm}
      primaryLoading={isPending}
      secondaryLabel="Behold abonnement"
      onSecondary={handleKeepSubscription}
    >
      <Text style={styles.label}>DET BETYDER</Text>
      <View style={styles.group}>
        {ITEMS.map((item, i) => (
          <View key={item} style={[styles.row, i < ITEMS.length - 1 && styles.rowDivider]}>
            <IconAlertSquareRounded size={17} color={RED} />
            <Text style={styles.rowText}>{item}</Text>
          </View>
        ))}
      </View>
    </OffboardingLayout>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: "InterSemiBold", fontSize: 11, letterSpacing: 1.4, color: GRAY, marginBottom: 10, marginLeft: 4 },
  group: {
    backgroundColor: PANEL,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    overflow: "hidden",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, paddingHorizontal: 16 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: BORDER },
  rowText: { flex: 1, fontFamily: "Inter", fontSize: 14, lineHeight: 20, color: CLOUD },
});
