import { useQuery } from "@tanstack/react-query";

/**
 * A single Travel Sense trip/package surfaced on the in-app Rejser page.
 * Shape is intentionally partner-agnostic — map the Travel Sense API response
 * onto this in `getTravelDeals` when the integration goes live.
 */
export interface TravelDeal {
  id: string;
  title: string;
  /** Home venue / stadium, e.g. "Anfield". */
  stadium?: string;
  /** Human-readable match/travel date, e.g. "15. mar 2026". */
  date?: string;
  /** Formatted price incl. currency, e.g. "fra 4.995 kr.". */
  price?: string;
  /** Absolute image URL for the card. */
  image?: string;
  /** Deep link to the trip on Travel Sense. */
  url?: string;
  /** Whether the member discount applies to this trip. */
  memberDiscount?: boolean;
}

/**
 * Fetch live Travel Sense trips.
 *
 * INTEGRATION SLOT — currently returns an empty list, which renders the
 * "kommer snart" placeholder on the Rejser page. To go live, replace the body
 * below with the real call (Travel Sense REST feed, a Supabase edge function
 * proxy, or a `travel_deals` table) and map each row onto `TravelDeal`. The
 * page (`app/(protected)/(tabs)/rejser/index.web.tsx`) consumes this hook and
 * renders the card grid automatically once the list is non-empty.
 */
export const getTravelDeals = async (): Promise<TravelDeal[]> => {
  // TODO(travelsense): wire the live Travel Sense feed here and map onto TravelDeal[].
  return [];
};

export const useTravelDeals = () =>
  useQuery({
    queryKey: ["travel_deals"],
    queryFn: getTravelDeals,
  });
