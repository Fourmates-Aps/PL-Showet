import { useUserProfileId } from "@/api/profile";
import { Loading, Paywall } from "@/components/paywall/Paywall";
import { Screen } from "@/components/Screen";
import { getIsConfigured } from "@/services/subscription/getIsConfigured";
import { initializePurchases } from "@/services/subscription/initialize";
import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
import { useState } from "react";
import { useInterval } from "usehooks-ts";

export default function BecomeMember() {
  const [isConfigured, setIsConfigured] = useState(false);
  const { image = "https://plshowet.dk/images/app/become-member-2.jpg", title = "Bliv endnu skarpere på Premier League" } =
    useExtractedLocalSearchParams();
  const userProfileId = useUserProfileId();

  useInterval(
    async () => {
      if (isConfigured || !userProfileId) return;

      setIsConfigured(await getIsConfigured());

      /**
       * In some instances the purchases can be not configured at this stage
       * so to avoid a race condition we need to check for that
       */
      initializePurchases(userProfileId);
    },
    isConfigured ? null : 500,
  );

  if (!isConfigured) {
    return (
      <Screen center backgroundColor="#0d0013">
        <Loading />
      </Screen>
    );
  }

  return <Paywall image={image} title={title} />;
}
