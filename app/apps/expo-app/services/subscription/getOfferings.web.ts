import { Purchases } from "@revenuecat/purchases-js";
import { Offerings } from "./types";

export const getOfferings = async (): Promise<Offerings> => {
  if (!Purchases.isConfigured()) {
    throw new Error("Purchases is not configured");
  }

  return await Purchases.getSharedInstance().getOfferings();
}