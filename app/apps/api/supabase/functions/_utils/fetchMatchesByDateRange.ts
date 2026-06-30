import { SportmonksMatch } from "../_types/sportmonks.types.ts";
import { fetchMatches } from "./fetchMatches.ts";
import { getSportmonksDateFormat } from "./getSportmonksDateFormat.ts";
import { parseMatches } from "./parseMatches.ts";

interface FetchMatchesByDateRangeProps {
  startDate: Date;
  endDate: Date;
}

/** Date range in YYYY-MM-DD format */
const getDateRange = (startDate: Date, endDate: Date) => getSportmonksDateFormat(startDate) + "/" + getSportmonksDateFormat(endDate);

export const fetchMatchesByDateRange = async ({ startDate, endDate }: FetchMatchesByDateRangeProps): Promise<SportmonksMatch[]> => {
  const dateRange = getDateRange(startDate, endDate);

  const endpoint = `between/${dateRange}`;

  const response = await fetchMatches(endpoint);

  if (!response?.data) return [];

  const matches = parseMatches(response);

  return matches;
};
