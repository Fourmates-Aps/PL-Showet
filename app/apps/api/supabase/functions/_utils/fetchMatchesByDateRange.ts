import { SportmonksMatch } from "../_types/sportmonks.types.ts";
import { fetchMatches } from "./fetchMatches.ts";
import { getSportmonksDateFormat } from "./getSportmonksDateFormat.ts";
import { parseMatches } from "./parseMatches.ts";

interface FetchMatchesByDateRangeProps {
  startDate: Date;
  endDate: Date;
  /** Active season's Sportmonks id — scopes the fetch to this league/season only. */
  seasonSportmonksId: number;
  /** Sportmonks pages results (25 by default, max 50). Raise it for multi-week windows. */
  perPage?: number;
}

/** Date range in YYYY-MM-DD format */
const getDateRange = (startDate: Date, endDate: Date) => getSportmonksDateFormat(startDate) + "/" + getSportmonksDateFormat(endDate);

export const fetchMatchesByDateRange = async ({ startDate, endDate, seasonSportmonksId, perPage }: FetchMatchesByDateRangeProps): Promise<SportmonksMatch[]> => {
  const dateRange = getDateRange(startDate, endDate);

  const endpoint = `between/${dateRange}`;

  // The unfiltered `between` endpoint returns a capped page across EVERY subscribed
  // league (31 on the Growth plan) — the Premier League may not even be on that page,
  // so the per-round count never matches and no round is created. Scope to the active
  // season so only its fixtures are counted.
  const response = await fetchMatches(endpoint, `&filters=fixtureSeasons:${seasonSportmonksId}${perPage ? `&per_page=${perPage}` : ""}`);

  if (!response?.data) return [];

  const matches = parseMatches(response);

  return matches;
};
