import { handleError } from "./handleError.ts";

const SPORTMONKS_BASE_URL = Deno.env.get('SPORTMONKS_BASE_URL');
const SPORTMONKS_API_KEY = Deno.env.get('SPORTMONKS_API_KEY');

export const fetchMatches = async (endpoint: string, filters?: string) => {
  // Without a league/season filter the `between` endpoint returns every league
  // the plan covers, capped at one page (~25), so a Premier League round can be
  // pushed off page 1 entirely. Scope the query and raise per_page so a whole
  // round comes back in one call.
  const filterParam = filters ? `&filters=${filters}` : "";
  const apiUrl = `${SPORTMONKS_BASE_URL}/fixtures/${endpoint}?api_token=${SPORTMONKS_API_KEY}&include=participants;scores${filterParam}&per_page=50`;

  const response = await fetch(apiUrl);

  if (!response.ok) {
    handleError("Fetching matches", response.statusText);
  }

  return await response.json();
};
