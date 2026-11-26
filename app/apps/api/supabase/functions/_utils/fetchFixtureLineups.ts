import { handleError } from "./handleError.ts";

const SPORTMONKS_BASE_URL = Deno.env.get("SPORTMONKS_BASE_URL");
const SPORTMONKS_API_KEY = Deno.env.get("SPORTMONKS_API_KEY");

/**
 * One fixture with its lineups + each lineup's player. Separate from
 * `fetchMatches` (which hardcodes `include=participants;scores`) because the
 * player vote needs the squad, which the match-state syncs never fetch.
 */
const INCLUDE = "participants;lineups.player;lineups.position";

export const fetchFixtureLineups = async (sportmonksId: number) => {
  const url = `${SPORTMONKS_BASE_URL}/fixtures/${sportmonksId}?api_token=${SPORTMONKS_API_KEY}&include=${INCLUDE}`;

  const response = await fetch(url);

  if (!response.ok) {
    handleError("Fetching fixture lineups", response.statusText);
  }

  return await response.json();
};

/** Lineups for many fixtures in one call (the `multi` endpoint, ≤50 ids). */
export const fetchFixturesLineupsMulti = async (sportmonksIds: number[]) => {
  const url = `${SPORTMONKS_BASE_URL}/fixtures/multi/${sportmonksIds.join(",")}?api_token=${SPORTMONKS_API_KEY}&include=${INCLUDE}`;

  const response = await fetch(url);

  if (!response.ok) {
    handleError("Fetching fixtures lineups (multi)", response.statusText);
  }

  return await response.json();
};

/**
 * A team's FULL squad — every registered player, whether or not they featured
 * in the round's match. With a seasonId it pulls that exact season's roster
 * (`/squads/seasons/{seasonId}/teams/{id}`, i.e. the 2026/27 squad); without
 * one it falls back to the team's current squad. `include=player` brings each
 * player's name/image/position. This is what makes the vote cover "all players,
 * played or not".
 */
export const fetchTeamSquad = async (teamId: number, seasonId?: number) => {
  const path = seasonId ? `squads/seasons/${seasonId}/teams/${teamId}` : `squads/teams/${teamId}`;
  const url = `${SPORTMONKS_BASE_URL}/${path}?api_token=${SPORTMONKS_API_KEY}&include=player`;

  const response = await fetch(url);

  if (!response.ok) {
    handleError("Fetching team squad", response.statusText);
  }

  return await response.json();
};
