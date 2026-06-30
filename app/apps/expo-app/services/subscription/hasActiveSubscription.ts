import { EntitlementInfos } from "@revenuecat/purchases-js";
import { PurchasesEntitlementInfos } from "react-native-purchases";

export const hasActiveSubscription = (entitlements?: EntitlementInfos | PurchasesEntitlementInfos | null) => {
  if (!entitlements) return false;

  return typeof entitlements.active?.["pl_klubben"] !== "undefined";
}