import { Purchases, Package as RCPackage } from "@revenuecat/purchases-js";
import { Package } from "./types";

export const purchasePackage = async (pkg: Package) => await Purchases.getSharedInstance().purchase({ rcPackage: pkg as RCPackage });