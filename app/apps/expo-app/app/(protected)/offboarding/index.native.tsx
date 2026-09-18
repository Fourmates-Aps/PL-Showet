import { useEffect } from "react";
import { router } from "expo-router";
import { OffboardingLayout } from "@/components/offboarding/OffboardingLayout";
import { track } from "@/tracking";

/**
 * Native twin of `offboarding/index.tsx` — step 1 of the cancellation flow.
 *
 * The route file is shared with the website's build, so this sits beside it
 * rather than replacing it. Only the presentation changed: same tracking event
 * on mount, same two destinations.
 */
export default function CancelIntent() {
  useEffect(() => {
    track("SUBSCRIPTION_CANCEL_ATTEMPT", {});
  }, []);

  return (
    <OffboardingLayout
      title="Er du sikker på, at du vil afmelde dit abonnement?"
      subtitle="Du vil fortsat have adgang indtil den nuværende periode slutter."
      primaryLabel="Fortsæt afmelding"
      onPrimary={() => router.push("/offboarding/reason")}
      secondaryLabel="Gå tilbage"
      onSecondary={() => router.back()}
    />
  );
}
