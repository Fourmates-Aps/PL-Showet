import Purchases from "react-native-purchases";
import { Offerings } from "./types";

export const getOfferings = async (): Promise<Offerings> => {
  if (!Purchases.isConfigured()) {
    throw new Error("Purchases is not configured");
  }

  return await Purchases.getOfferings();
}