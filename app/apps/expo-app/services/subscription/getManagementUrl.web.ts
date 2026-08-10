import { supabase } from "@/supabase/client";

/**
 * Web subscription management. The `@revenuecat/purchases-js` SDK returns
 * `customerInfo.managementURL = null` for Web Billing unless a portal URL is
 * configured, so instead we mint a single-use RevenueCat customer-portal URL via the
 * `subscription-portal` edge function (v2 `authenticated_management_url`). The portal
 * lets the member change or cancel. Fetch this on demand (on click) — it is single-use.
 */
export const getManagementUrl = async (): Promise<string | null> => {
  try {
    const { data, error } = await supabase.functions.invoke<{ url: string | null }>("subscription-portal", {
      body: {},
    });
    if (error) return null;
    return data?.url ?? null;
  } catch {
    return null;
  }
};
