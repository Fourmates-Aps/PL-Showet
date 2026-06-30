import { PurchasesOfferings, PurchasesPackage } from "react-native-purchases";
import { Package as RevenueCatPackage, Offerings as RevenueCatOfferings } from "@revenuecat/purchases-js";

export type Offerings = PurchasesOfferings | RevenueCatOfferings;
export type Package = PurchasesPackage | RevenueCatPackage;
export type Packages = PurchasesPackage[] | RevenueCatPackage[];