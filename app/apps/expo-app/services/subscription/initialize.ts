import { isIOS } from "@/utils/isIOS";
import Purchases from "react-native-purchases";

const apiKey = isIOS
  ? process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_IOS
  : process.env.EXPO_PUBLIC_REVENUECAT_API_KEY_ANDROID;

export const initializePurchases = async (appUserID: string) => {
  if (!apiKey) {
    throw new Error("RevenueCat API key not set");
  }

  if (await Purchases.isConfigured()) {
    return;
  }

  Purchases.configure({ apiKey, appUserID });

  if (__DEV__ && isIOS) {
    Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
  }
};
