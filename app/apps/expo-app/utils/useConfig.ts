import { getConfig } from "@/api/config";
import { useQuery } from "@tanstack/react-query";
import { Tables } from "auth/supabase/database.types";

const placeholderData: Tables<"config"> = {
  environment: __DEV__ ? "Development" : "Production",
  shouldDisplayFixtures: true,
  minimumRecommendedVersion: null,
  minimumRequiredVersion: null,
  isInAppPurchasesEnabled: true,
  shouldDisplayFixturesStatOverview: true,
  shouldDisplayHighlights: false,
  isNotificationsEnabled: false,
  shouldDisplayProfileSubmissions: false,
  isContactSupportEnabled: true,
}

export const useConfig = () => {
  const { data = placeholderData, ...config } = useQuery({
    queryKey: ["config"],
    queryFn: getConfig,
    placeholderData,
  });

  return { ...data, ...config };
};
