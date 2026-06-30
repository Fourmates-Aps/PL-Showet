import { Tables } from "../_types/database.types.ts";
import { Data } from "../_types/data.ts";
import { SportmonksMatch } from "../_types/sportmonks.types.ts";
import { handleError } from "./handleError.ts";

export const getFixtureBySportmonksId = (match: SportmonksMatch, fixtures?: Data<Tables<"fixtures_matches">[]>) => {
  if (!fixtures) {
    return { id: undefined, round_id: undefined, season_id: undefined, round_number: undefined };
  }

  const fixture = fixtures.data.find((fixture) => fixture.sportmonks_id === match.id);

  if (!fixture) {
    handleError(`Match ${match.name} not found by id ${match.id}`, match);
  }

  return fixture;
}