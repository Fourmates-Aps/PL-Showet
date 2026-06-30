import Purchases from "react-native-purchases";

export const getEntitlements = () => Purchases.getCustomerInfo().then((customerInfo) => customerInfo.entitlements);