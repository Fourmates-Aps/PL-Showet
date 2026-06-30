import { showToast } from "@/components/Toast";
import { log } from "@/logging";
import { router } from "expo-router";
import Purchases from "react-native-purchases";
import { syncCustomerInfo } from "./syncCustomerInfo";

export async function restorePurchases() {
  try {
    Purchases.restorePurchases();

    const is_member = await syncCustomerInfo();

    if (is_member) {
      showToast({
        text: "Dit medlemskab er blevet gendannet",
        status: "success",
        visibilityTime: 5000,
      });

      router.dismissAll();
    }
  } catch (e: unknown) {
    log("Error restoring purchases", { message: e instanceof Error ? e.message : "Unknown error" });
    showToast({
      text: "Der er intet abonnement at gendanne",
      status: "error",
    });
  }
}