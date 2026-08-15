import { useQuery } from "@tanstack/react-query";
import { matchEnglishClub, PREMIER_LEAGUE_CODES } from "@/utils/matchClubByName";

export type TravelLeague = "premier-league" | "championship" | "cups";

/**
 * A single football trip surfaced on the in-app Rejser page, normalised from the
 * Travel Sense partner feed (see `getTravelDeals`). The feed is partner-agnostic
 * and worldwide; we map + filter it down to trips involving an English club the
 * app recognises so cards get real club colours and the league/team filters work.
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
  /** Human-readable match/travel date, e.g. "15. aug 2026". */
  date?: string | null;
  /** Normal price in DKK. */
  normalPrice?: number | null;
  /** Discounted member price in DKK. */
  memberPrice?: number | null;
  /** Optional background image URL for the card. */
  image?: string | null;
  /** Booking deep link (already carries `?partner=pl-showet` tracking). */
  url?: string | null;
  /** Package is sold out — booking is disabled. */
  soldOut?: boolean;
}

// ── Travel Sense partner feed ────────────────────────────────────────────────
// CORS is open (`access-control-allow-origin: *`, `cache-control: max-age=600`),
// so we fetch it directly from the client on both native and web — no proxy.
// `include_no_discount=1` is required: without it the feed returns only matches
// that currently carry a member discount, and today almost none do, so the page
// would be empty. Travel Sense sets discounts per match on their side; the member
// price then surfaces automatically.
const FEED_URL = "https://www.travelsense.dk/partner-feed.php?partner=pl-showet&club=all&format=json&include_no_discount=1";

interface FeedItem {
  product_id: number;
  name: string;
  url: string;
  price: number;
  discount_pct: number;
  member_price: number;
  sold_out: boolean;
  image: string | null;
  match_date: string | null;
  trip_start_date: string | null;
}

interface FeedResponse {
  count: number;
  items: FeedItem[];
}

const DA_MONTHS = ["jan", "feb", "mar", "apr", "maj", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

/** "2026-08-15" → "15. aug 2026". Returns null on anything unparseable. */
const formatDanishDate = (iso?: string | null): string | null => {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map((p) => parseInt(p, 10));
  if (!y || !m || !d || m < 1 || m > 12) return null;
  return `${d}. ${DA_MONTHS[m - 1]} ${y}`;
};

/** A `(...)` tag in the title is a competition only if it reads like one, not "(KUN BILLET)". */
const competitionTag = (name: string): string | null => {
  const paren = name.match(/\(([^)]+)\)/)?.[1]?.trim();
  if (paren && /cup|league|liga|europa|champions|\bfa\b|efl|conference/i.test(paren)) return paren;
  return null;
};

/** A domestic cup game (Carabao/EFL/League Cup, FA Cup, Community Shield) — its own
 *  "Cups" filter bucket. European "… League" ties stay under the club's league. */
const isCupCompetition = (name: string): boolean => {
  const paren = name.match(/\(([^)]+)\)/)?.[1] ?? "";
  return /\bcup\b|carabao|community shield/i.test(paren);
};

/** Map one feed item onto a TravelDeal, or null if no English club is involved. */
const mapFeedItem = (item: FeedItem): TravelDeal | null => {
  // Strip any parenthetical tag ("(Carabao Cup)", "(KUN BILLET)") before parsing sides.
  const clean = item.name.replace(/\([^)]*\)/g, "").trim();
  const sep = clean.indexOf(" - ");
  const homeName = (sep >= 0 ? clean.slice(0, sep) : clean).trim();
  // For multi-match packages ("A - B, C - D & E - F") keep only the first opponent.
  const awayName =
    sep >= 0
      ? clean
          .slice(sep + 3)
          .split(/[,&]/)[0]
          .trim()
      : "";

  const homeCode = matchEnglishClub(homeName);
  const awayCode = matchEnglishClub(awayName);
  const clubCode = homeCode ?? awayCode;
  if (!clubCode) return null; // not an English-club trip — drop it

  const league: TravelLeague = isCupCompetition(item.name) ? "cups" : PREMIER_LEAGUE_CODES.has(clubCode) ? "premier-league" : "championship";
  const competition = competitionTag(item.name) ?? (league === "premier-league" ? "Premier League" : league === "cups" ? "Cup" : "Championship");

  return {
    id: String(item.product_id),
    league,
    homeTeam: clubCode,
    awayTeam: awayCode,
    opponent: awayName || null,
    title: item.name,
    competition,
    date: formatDanishDate(item.match_date ?? item.trip_start_date),
    // Treat 0 as "no price set" (ticket-only / awaiting-price packages) so the
    // card shows a "Se pris" call-to-action instead of "fra 0 kr.".
    normalPrice: item.price || null,
    memberPrice: item.member_price || null,
    image: item.image || null,
    url: item.url || null,
    soldOut: !!item.sold_out,
  };
};

/**
 * Fetch football trips from the Travel Sense partner feed, normalised onto
 * `TravelDeal[]` and filtered to trips involving an English club the app knows.
 * The Rejser page (native + web) consumes this via `useTravelDeals` and renders
 * + filters automatically.
 */
export const getTravelDeals = async (): Promise<TravelDeal[]> => {
  const res = await fetch(FEED_URL, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Travel feed error: ${res.status}`);
  const data: FeedResponse = await res.json();

  // Soonest match first; undated trips sink to the bottom.
  const sortKey = (i: FeedItem) => i.match_date ?? i.trip_start_date ?? "9999-99-99";
  const items = [...(data.items ?? [])].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));

  return items.map(mapFeedItem).filter((d): d is TravelDeal => d !== null);
};

export const useTravelDeals = () =>
  useQuery({
    queryKey: ["travel_deals"],
    queryFn: getTravelDeals,
    staleTime: 10 * 60 * 1000, // matches the feed's server-side 10-min cache
  });
