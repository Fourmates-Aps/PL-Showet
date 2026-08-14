import { Purchases } from "@revenuecat/purchases-js";

const apiKey = process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_WEB;

/**
 * Binds the RevenueCat (web) SDK to `appUserId`, switching users when it is
 * already configured for someone else.
 *
 * The SDK is a singleton that can only be `configure`d once per page load, so
 * after the first user signs in it stays bound to that id across client-side
 * logout/login (the SPA does not reload the page). The old implementation
 * early-returned whenever `isConfigured()` was true, which meant a *second*
 * user's purchases were attributed to the FIRST user's RevenueCat/Stripe
 * customer. We now call `changeUser` so the SDK always tracks the currently
 * authenticated user before any purchase is made.
 */
export const initializePurchases = async (appUserId: string) => {
  if (!apiKey) {
    throw new Error("RevenueCat API key not set");
  }

  if (Purchases.isConfigured()) {
    const current = Purchases.getSharedInstance().getAppUserId();
    if (current !== appUserId) {
      await Purchases.getSharedInstance().changeUser(appUserId);
    }
    return;
  }

  Purchases.configure({ apiKey, appUserId });
};
