import { Tables } from "../_types/database.types.ts";
import { SportmonksMatch, SportmonksMatchState } from "../_types/sportmonks.types.ts";

export const matchFinishedStates = [
  SportmonksMatchState.FULL_TIME,
  SportmonksMatchState.FINISHED_AFTER_EXTRA_TIME,
  SportmonksMatchState.FULL_TIME_AFTER_PENALTY_SHOOTOUT
];


export const didMatchFinish = (match: Pick<SportmonksMatch, "state_id"> | Pick<Tables<"fixtures_matches">, "state">) => {
  const state = "state_id" in match ? match.state_id : match.state;

  return [
    SportmonksMatchState.FULL_TIME,
    SportmonksMatchState.FINISHED_AFTER_EXTRA_TIME,
    SportmonksMatchState.FULL_TIME_AFTER_PENALTY_SHOOTOUT
  ].includes(state);
}