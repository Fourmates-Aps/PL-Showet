import { handleError } from "./handleError.ts";

const SPORTMONKS_BASE_URL = Deno.env.get("SPORTMONKS_BASE_URL");
const SPORTMONKS_API_KEY = Deno.env.get("SPORTMONKS_API_KEY");

/**
 * One fixture with its lineups + each lineup's player. Separate from
 * `fetchMatches` (which hardcodes `include=participants;scores`) because the
 * player vote needs the squad, which the match-state syncs never fetch.
 */
export const fetchFixtureLineups = async (sportmonksId: number) => {
  const url = `${SPORTMONKS_BASE_URL}/fixtures/${sportmonksId}?api_token=${SPORTMONKS_API_KEY}&include=participants;lineups.player;lineups.position`;

  const response = await fetch(url);

  if (!response.ok) {
    handleError("Fetching fixture lineups", response.statusText);
  }

  return await response.json();
};
