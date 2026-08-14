import { isIOS } from "@/utils/isIOS";
import Purchases from "react-native-purchases";

const apiKey = isIOS
  ? process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_IOS
  : process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID;

/**
 * Binds the RevenueCat (native) SDK to `appUserID`, switching users via
 * `logIn` when it is already configured for someone else. The old
 * implementation early-returned whenever the SDK was already configured, so a
 * second user who signed in after a logout kept the FIRST user's RevenueCat
 * identity — and their purchases were attributed to that previous user. We now
 * `logIn` the current user so purchases always use the authenticated identity.
 */
export const initializePurchases = async (appUserID: string) => {
  if (!apiKey) {
    throw new Error("RevenueCat API key not set");
  }

  if (await Purchases.isConfigured()) {
    const current = await Purchases.getAppUserID();
    if (current !== appUserID) {
      await Purchases.logIn(appUserID);
    }
    return;
  }

  Purchases.configure({ apiKey, appUserID });

  if (__DEV__ && isIOS) {
    Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
  }
};
