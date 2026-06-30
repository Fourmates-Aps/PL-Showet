import Purchases, { PurchasesPackage } from "react-native-purchases";
import { Package } from "./types";

export const purchasePackage = async (pkg: Package) => await Purchases.purchasePackage(pkg as PurchasesPackage);