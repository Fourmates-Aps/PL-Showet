import { getEntitlements } from "@/services/subscription/getEntitlements";
import { getManagementUrl } from "@/services/subscription/getManagementUrl";
import { supabase } from "@/supabase/client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Tables } from "auth/supabase/database.types";
import { queryClient } from "./client";
import { useUserProfile, useUserProfileId } from "./profile";

export const useEntitlements = () => {
  return useQuery({
    queryKey: ["subscription_entitlements"],
    queryFn: async () => await getEntitlements(),
  });
};

export const useActiveEntitlement = () => {
  return useQuery({
    queryKey: ["subscription_entitlements"],
    queryFn: async () => await getEntitlements(),
    select: (entitlements) => entitlements.active["pl_klubben"],
  });
};

export const useSubscriptionManagementUrl = () => {
  return useQuery({
    queryKey: ["subscription_management_url"],
    queryFn: async () => {
      return await getManagementUrl();
    },
  });
};

/**
 * Mint a single-use RevenueCat customer-portal URL on demand (Web Billing / Stripe)
 * so the member can change their card. Fetched on click — the URL is single-use, so
 * a useQuery-on-mount value would be stale by the time it's opened. Returns `reason`
 * when there is no portal (store / promotional / none) so the caller can message.
 */
export const useSubscriptionPortal = () => {
  return useMutation({
    mutationFn: async (): Promise<{ url: string | null; reason?: string }> => {
      const { data, error } = await supabase.functions.invoke<{ url: string | null; reason?: string }>("subscription-portal", {
        body: {},
      });
      if (error) throw error;
      return data ?? { url: null };
    },
  });
};

/**
 * Mint a Frisbii-hosted "change payment method" session for the legacy member's
 * existing subscription and return its URL — the Frisbii equivalent of the
 * RevenueCat portal. Called on click; the caller navigates the browser to the URL.
 */
export const useLegacyUpdateCard = () =>
  useMutation({
    mutationFn: async (): Promise<string | null> => {
      const { data, error } = await supabase.functions.invoke<{ url?: string }>("subscription-legacy-update-card", {
        method: "POST",
      });
      if (error) throw error;
      return data?.url ?? null;
    },
  });

export const useLegacySubscription = () => {
  const user_id = useUserProfileId();

  return useQuery({
    queryKey: ["legacy_subscription", user_id],
    queryFn: async () => {
      if (!user_id) throw new Error("User ID is required");

      // maybeSingle (not single): a user with no legacy row is normal (RevenueCat
      // or comped members). `.single()` returns PostgREST 406 on zero rows, which
      // would throw and make callers treat "no legacy row" as an error.
      const { data, error } = await supabase.from("legacy_subscriptions").select("*").eq("user_id", user_id).maybeSingle();

      if (error) throw error;
      return data; // null when the user has no legacy subscription
    },
  });
};

export const useCancelLegacySubscription = () => {
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.functions.invoke("subscription-legacy-cancel", {
        method: "POST",
      });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["legacy_subscription"] });
    },
  });
};

export const useResumeLegacySubscription = () => {
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.functions.invoke("subscription-legacy-resume", {
        method: "POST",
      });
      if (error) throw error;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["legacy_subscription"] });
    },
  });
};

// selectIsSubscribed: ({ customerInfo }) => customerInfo && Object.keys(customerInfo.entitlements.active).length > 0,
