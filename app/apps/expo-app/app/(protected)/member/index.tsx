import { useEffect } from "react";
import { router } from "expo-router";

// The rest are kept alongside the commented-out body so restoring it is one step.
// import { useUserProfileId } from "@/api/profile";
// import { Loading, Paywall } from "@/components/paywall/Paywall";
// import { Screen } from "@/components/Screen";
// import { getIsConfigured } from "@/services/subscription/getIsConfigured";
// import { initializePurchases } from "@/services/subscription/initialize";
// import { useExtractedLocalSearchParams } from "@/utils/useRouteId";
// import { useState } from "react";
// import { useInterval } from "usehooks-ts";

/**
 * IN-APP PURCHASE DISABLED — memberships are bought on plshowet.dk.
 *
 * Everything below is commented out rather than deleted: the database is the
 * source of truth for entitlement, so the app only ever READS whether someone is
 * a member. It no longer sells anything. Restoring this screen is uncommenting
 * the block and nothing else.
 *
 * Deliberately says nothing about where to subscribe. An app that simply does
 * not offer a purchase is accepted; one that points users to an external
 * purchase flow is what App Store guideline 3.1.1 refuses.
 *
 * `index.web.tsx` is untouched — plshowet.dk keeps its own paywall.
 */
export default function BecomeMember() {
  /* Backstop. `components/profile/ProfileMatches.tsx` still pushes this route and
     is shared with the website, so it cannot be edited here without changing
     plshowet.dk. Going straight back makes that button a no-op instead of
     dropping the user on an empty screen, and covers any other path I missed. */
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, []);

  return null;

  // const [isConfigured, setIsConfigured] = useState(false);
  // const { image = "https://plshowet.dk/images/app/become-member-2.jpg", title = "Bliv endnu skarpere på Premier League" } =
  //   useExtractedLocalSearchParams();
  // const userProfileId = useUserProfileId();

  // useInterval(
  //   async () => {
  //     if (isConfigured || !userProfileId) return;

  //     setIsConfigured(await getIsConfigured());

  //     /**
  //      * In some instances the purchases can be not configured at this stage
  //      * so to avoid a race condition we need to check for that
  //      */
  //     initializePurchases(userProfileId);
  //   },
  //   isConfigured ? null : 500,
  // );

  // if (!isConfigured) {
  //   return (
  //     <Screen center backgroundColor="#0d0013">
  //       <Loading />
  //     </Screen>
  //   );
  // }

  // return <Paywall image={image} title={title} />;
}
