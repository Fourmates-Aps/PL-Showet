import { queryClient } from "@/api/client";
import { supabase } from "@/supabase/client";
import Purchases from "react-native-purchases";
import { hasActiveSubscription } from "./hasActiveSubscription";
import { getCustomerInfo } from "./getCustomerInfo";
import { log } from "@/logging";

export async function syncCustomerInfo() {
  try {
    const customerInfo = await getCustomerInfo();

    const { entitlements, originalAppUserId } = customerInfo;

    const is_member = hasActiveSubscription(entitlements);
    
    await supabase
      .from("profiles")
      .update({ is_member })
      .eq("id", originalAppUserId)
      .throwOnError();
    
    await queryClient.invalidateQueries({ queryKey: ["subscription_entitlements"] });
    await queryClient.invalidateQueries({ queryKey: ["subscription_management_url"] });
    await queryClient.invalidateQueries({ queryKey: ["profile", originalAppUserId] });

    return { is_member };
  } catch (error) {
    log("Unable to sync customer info", { error });

    return { is_member: false };
  }
}
