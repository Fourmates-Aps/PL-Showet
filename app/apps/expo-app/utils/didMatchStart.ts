import { FixturesMatch } from "@/types/Fixtures";
import { FixturesMatchState } from "auth/types";

export const notStartedMatchStates = [
  FixturesMatchState.SUSPENDED,
  FixturesMatchState.DELAYED,
  FixturesMatchState.TBA,
  FixturesMatchState.CANCELLED,
  FixturesMatchState.POSTPONED,
  FixturesMatchState.WALKOVER,
  FixturesMatchState.NOT_STARTED
];

export const didMatchStart = (match: Pick<FixturesMatch, "state">) => !notStartedMatchStates.includes(match.state);

export const didMatchFinish = (match: Pick<FixturesMatch, "state">) => [
  FixturesMatchState.FULL_TIME,
  FixturesMatchState.FULL_TIME_AFTER_PENALTY_SHOOTOUT,
  FixturesMatchState.FINISHED_AFTER_EXTRA_TIME,
].includes(match.state);