import { Purchases } from "@revenuecat/purchases-js";

export const getCustomerInfo = () => Purchases.getSharedInstance().getCustomerInfo();