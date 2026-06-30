import { Purchases } from "@revenuecat/purchases-js";

const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_WEB;

export const initializePurchases = (appUserId: string) => {
  if (!apiKey) {
    throw new Error("RevenueCat API key not set");
  }

  if (Purchases.isConfigured()) {
    return;
  }

  Purchases.configure({ apiKey, appUserId });
};
