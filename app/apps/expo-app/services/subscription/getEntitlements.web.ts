import { Purchases } from "@revenuecat/purchases-js";

export const getEntitlements = () => Purchases.getSharedInstance().getCustomerInfo().then((customerInfo) => customerInfo.entitlements);