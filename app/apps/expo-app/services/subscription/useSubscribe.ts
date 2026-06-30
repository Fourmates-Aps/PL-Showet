import { track } from "@/tracking";
import { router } from "expo-router";
import { useCallback } from "react";
import { Alert } from "react-native";
import { useConfig } from "../../utils/useConfig";

export function useSubscribe() {
  const { isInAppPurchasesEnabled } = useConfig();

  const subscribe = useCallback((trackingOptions: object = {}) => {
    track("SUBSCRIPTION_PAYWALL_VIEW", trackingOptions);

    router.push("/member");
  }, [isInAppPurchasesEnabled]);

  return subscribe;
}
