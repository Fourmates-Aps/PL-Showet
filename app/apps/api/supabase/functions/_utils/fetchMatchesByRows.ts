import { Tables } from "../_types/database.types.ts";
import { Data } from "../_types/data.ts";
import { SportmonksMatch } from "../_types/sportmonks.types.ts";
import { fetchMatches } from "./fetchMatches.ts";
import { parseMatches } from "./parseMatches.ts";

export const fetchMatchesByRows = async ({ data }: Data<Tables<"fixtures_matches">[]> ): Promise<SportmonksMatch[]> => {
  const ids = data.map((match) => match.sportmonks_id).join(',');

  const endpoint = `multi/${ids}`;
  
  const response = await fetchMatches(endpoint);
  const matches = parseMatches(response);

  return matches;
};
