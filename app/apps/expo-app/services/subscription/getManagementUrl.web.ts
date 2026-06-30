import { Purchases } from "@revenuecat/purchases-js";

export const getManagementUrl = () => Purchases.isConfigured()
  ? Purchases.getSharedInstance().getCustomerInfo().then((customerInfo) => customerInfo.managementURL)
  : Promise.resolve(null);