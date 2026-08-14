import Purchases from "react-native-purchases";

const ANONYMOUS_PREFIX = "$RCAnonymousID:";

/**
 * Clears the RevenueCat (native) identity on sign-out so the next user who logs
 * in is never attributed to the previous one. `logOut` resets the SDK to a new
 * anonymous user; it throws for users who are already anonymous, so guard it.
 */
export const logoutPurchases = async () => {
  if (!(await Purchases.isConfigured())) return;

  const current = await Purchases.getAppUserID();
  if (current.startsWith(ANONYMOUS_PREFIX)) return;

  await Purchases.logOut();
};
