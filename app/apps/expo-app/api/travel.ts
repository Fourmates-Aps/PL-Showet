import { useQuery } from "@tanstack/react-query";

export type TravelLeague = "premier-league" | "championship";

/**
 * A single football trip surfaced on the in-app Rejser page. Shape is
 * partner-agnostic — map the real trips API response onto this in
 * `getTravelDeals` when the integration goes live.
 */
export interface TravelDeal {
  id: string;
  league: TravelLeague;
  /** Home club code (a `Club` enum value, e.g. "LIV") — drives the card colour. */
  homeTeam: string;
  /** Away club code, when it maps to a `Club` value. */
  awayTeam?: string | null;
  /** Free-text opponent name when the away side has no club code. */
  opponent?: string | null;
  /** Full match title, e.g. "Liverpool – Manchester United". */
  title: string;
  /** League display label, e.g. "Premier League". */
  competition?: string | null;
  stadium?: string | null;
  /** Human-readable match/travel date, e.g. "15. mar 2026". */
  date?: string | null;
  /** Normal price in DKK. */
  normalPrice?: number | null;
  /** Discounted member price in DKK. */
  memberPrice?: number | null;
  /** Optional background image URL for the card. */
  image?: string | null;
  /** Booking deep link. */
  url?: string | null;
}

// Placeholder trips so the page renders its real design until the trips API is
// wired. Replace the body of `getTravelDeals` with the live call and drop this.
const PLACEHOLDER_DEALS: TravelDeal[] = [
  {
    id: "liv-mun",
    league: "premier-league",
    homeTeam: "LIV",
    awayTeam: "MUN",
    title: "Liverpool – Manchester United",
    competition: "Premier League",
    stadium: "Anfield",
    date: "15. mar 2026",
    normalPrice: 5495,
    memberPrice: 4995,
  },
  {
    id: "ars-che",
    league: "premier-league",
    homeTeam: "ARS",
    awayTeam: "CHE",
    title: "Arsenal – Chelsea",
    competition: "Premier League",
    stadium: "Emirates Stadium",
    date: "22. mar 2026",
    normalPrice: 4995,
    memberPrice: 4495,
  },
  {
    id: "mci-tot",
    league: "premier-league",
    homeTeam: "MCI",
    awayTeam: "TOT",
    title: "Manchester City – Tottenham",
    competition: "Premier League",
    stadium: "Etihad Stadium",
    date: "5. apr 2026",
    normalPrice: 4795,
    memberPrice: 4295,
  },
  {
    id: "new-liv",
    league: "premier-league",
    homeTeam: "NEW",
    awayTeam: "LIV",
    title: "Newcastle – Liverpool",
    competition: "Premier League",
    stadium: "St James' Park",
    date: "12. apr 2026",
    normalPrice: 4595,
    memberPrice: 4150,
  },
  {
    id: "lee-cov",
    league: "championship",
    homeTeam: "LEE",
    awayTeam: "COV",
    title: "Leeds United – Coventry",
    competition: "Championship",
    stadium: "Elland Road",
    date: "28. mar 2026",
    normalPrice: 3495,
    memberPrice: 3150,
  },
  {
    id: "sun-hul",
    league: "championship",
    homeTeam: "SUN",
    awayTeam: "HUL",
    title: "Sunderland – Hull City",
    competition: "Championship",
    stadium: "Stadium of Light",
    date: "4. apr 2026",
    normalPrice: 3295,
    memberPrice: 2995,
  },
];

/**
 * Fetch football trips.
 *
 * INTEGRATION SLOT — currently returns placeholder trips so the Rejser page
 * renders its real layout. To go live, replace the body with the trips API call
 * (Travel Sense feed / Supabase edge function / `travel_deals` table) and map
 * each row onto `TravelDeal`. The page consumes this hook and renders + filters
 * automatically.
 */
export const getTravelDeals = async (): Promise<TravelDeal[]> => {
  // TODO(travel-api): replace with the live trips feed mapped onto TravelDeal[].
  return PLACEHOLDER_DEALS;
};

export const useTravelDeals = () =>
  useQuery({
    queryKey: ["travel_deals"],
    queryFn: getTravelDeals,
  });
