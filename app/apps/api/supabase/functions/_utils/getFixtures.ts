import type { TablesInsert } from "../_types/database.types.ts";
import { GetFixturesProps } from "../_types/nextRoundProps.ts";
import { getFixtureBySportmonksId } from "./getFixtureBySportmonksId.ts";
import { getParticipants } from "./getParticipants.ts";
import { getScores } from "./getScores.ts";
import { handleError } from "./handleError.ts";

/**
 * Gets the match status for the passed fixtures
 */
export const getFixtures = ({ rows, matches, round }: GetFixturesProps): TablesInsert<"fixtures_matches">[] => matches.map((match) => {
  const { 
    id = crypto.randomUUID(),
    round_id = round?.id,
    season_id = round?.season_id,
    round_number = round?.number
  } = getFixtureBySportmonksId(match, rows);
  const { home, away } = getParticipants(match.participants);
  const { home_score, away_score } = getScores(match.scores);

  if (!home || !away || !match.starting_at || !round_id || !season_id || !round_number) {
    handleError(`Invalid match: ${match.name}`, { match, round });
  }

  const fixture: TablesInsert<"fixtures_matches"> = {
    home,
    away,
    home_score,
    away_score,
    sportmonks_id: match.id,
    starts_at: match.starting_at,
    state: match.state_id,
    id,
    round_id,
    round_number,
    season_id,
  };
  
  return fixture;
});
