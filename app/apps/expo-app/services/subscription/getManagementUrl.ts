import Purchases from "react-native-purchases";

export const getManagementUrl = async () => await Purchases.isConfigured()
  ? Purchases.getCustomerInfo().then((customerInfo) => customerInfo.managementURL)
  : Promise.resolve(null);