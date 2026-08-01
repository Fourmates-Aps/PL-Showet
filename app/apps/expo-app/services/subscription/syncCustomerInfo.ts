import { queryClient } from "@/api/client";
import { hasActiveSubscription } from "./hasActiveSubscription";
import { getCustomerInfo } from "./getCustomerInfo";
import { log } from "@/logging";

export async function syncCustomerInfo() {
  try {
    const customerInfo = await getCustomerInfo();

    const { entitlements, originalAppUserId } = customerInfo;

    const is_member = hasActiveSubscription(entitlements);

    // NOTE: profiles.is_member is written SERVER-SIDE by the `revenuecat-webhook`
    // edge function (the source of truth, enforced by RLS). The client no longer
    // writes it — it only refreshes the profile query to pick up the webhook's value.
    await queryClient.invalidateQueries({ queryKey: ["subscription_entitlements"] });
    await queryClient.invalidateQueries({ queryKey: ["subscription_management_url"] });
    await queryClient.invalidateQueries({ queryKey: ["profile", originalAppUserId] });

    return { is_member };
  } catch (error) {
    log("Unable to sync customer info", { error });

    return { is_member: false };
  }
}
