import { Purchases } from "@revenuecat/purchases-js";

/**
 * Clears the RevenueCat (web) identity on sign-out so the next user who logs in
 * is never attributed to the previous one. The web SDK has no `logOut`, so we
 * switch to a fresh anonymous RevenueCat user instead.
 */
export const logoutPurchases = async () => {
  if (!Purchases.isConfigured()) return;

  const instance = Purchases.getSharedInstance();
  if (instance.isAnonymous()) return;

  await instance.changeUser(Purchases.generateRevenueCatAnonymousAppUserId());
};
