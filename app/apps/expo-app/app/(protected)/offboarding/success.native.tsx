import { useState } from "react";
// eslint-disable-next-line no-restricted-imports -- matches the site's screens, which style RN primitives directly.
import { Text, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { router } from "expo-router";
import { IconCircleCheck } from "@tabler/icons-react-native";
import { useResumeLegacySubscription } from "@/api/subscription";
import { GOLD, GRAY, OffboardingLayout } from "@/components/offboarding/OffboardingLayout";
import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { track } from "@/tracking";

/**
 * Native twin of `offboarding/success.tsx` — the last step.
 *
 * Same resume call, same tracking event, same double `dismissAll` back to the
 * app; only the presentation follows the site's design language now.
 */
export default function CancelSuccess() {
  const [didResume, setDidResume] = useState(false);
  const { mutateAsync: resumeSubscription, isPending } = useResumeLegacySubscription();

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
      log(error);
    }
  };

  return (
    <OffboardingLayout
      title={didResume ? "Abonnement genoptaget" : "Abonnement stoppet"}
      primaryLabel="Tilbage til appen"
      onPrimary={handleBackToApp}
      primaryLoading={isPending}
      secondaryLabel={didResume ? undefined : "Start abonnement igen"}
      onSecondary={handleResubscribe}
    >
      <View style={styles.iconWrap}>
        <IconCircleCheck size={56} color={GOLD} strokeWidth={1.4} />
      </View>

      {!didResume && (
        <>
          <Text style={styles.body}>Der trækkes ikke flere betalinger.</Text>
          <Text style={styles.muted}>Du er altid velkommen tilbage.</Text>
        </>
      )}
    </OffboardingLayout>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: "center", marginTop: 8, marginBottom: 24 },
  body: { fontFamily: "Inter", fontSize: 15, lineHeight: 23, color: "#FAF9FB", textAlign: "center", marginBottom: 6 },
  muted: { fontFamily: "Inter", fontSize: 14, lineHeight: 22, color: GRAY, textAlign: "center" },
});
