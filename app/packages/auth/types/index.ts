import { z } from "zod";

export const FixtureSchema = z.object({
  id: z.number(),
  sport_id: z.number(),
  league_id: z.number(),
  season_id: z.number(),
  stage_id: z.number(),
  group_id: z.number().nullable(),
  aggregate_id: z.number().nullable(),
  round_id: z.number(),
  state_id: z.number(),
  venue_id: z.number(),
  name: z.string(),
  starting_at: z.string(),
  result_info: z.string(),
  leg: z.string(),
  details: z.string().nullable(),
  length: z.number(),
  placeholder: z.boolean(),
  has_odds: z.boolean(),
  has_premium_odds: z.boolean(),
  starting_at_timestamp: z.number()
});

export const ApiResponseSchema = z.object({
  data: z.array(FixtureSchema)
});

export enum FixturesMatchState {
  NOT_STARTED = 1,
  FIRST_HALF = 2,
  HALF_TIME = 3,
  SECOND_HALF = 22,
  FULL_TIME = 5,
  BREAK = 4,
  INPLAY_EXTRA_TIME = 6,
  EXTRA_TIME_BREAK = 21,
  FINISHED_AFTER_EXTRA_TIME = 7,
  PENALTY_BREAK = 25,
  PENALTY_SHOOTOUT = 9,
  FULL_TIME_AFTER_PENALTY_SHOOTOUT = 8,
  SUSPENDED = 11,
  DELAYED = 16,
  TBA = 13,
  CANCELLED = 12,
  POSTPONED = 10,
  WALKOVER = 14
}

export const fixturesMatchStateToReadableFormat: Record<typeof FixturesMatchState[number], string> = {
  [FixturesMatchState.NOT_STARTED]: "Not started",
  [FixturesMatchState.FIRST_HALF]: "First half",
  [FixturesMatchState.HALF_TIME]: "Half time",
  [FixturesMatchState.SECOND_HALF]: "Second half",
  [FixturesMatchState.FULL_TIME]: "Full time",
  [FixturesMatchState.BREAK]: "Break",
  [FixturesMatchState.INPLAY_EXTRA_TIME]: "Inplay extra time",
  [FixturesMatchState.EXTRA_TIME_BREAK]: "Extra time break",
  [FixturesMatchState.FINISHED_AFTER_EXTRA_TIME]: "Finished after extra time",
  [FixturesMatchState.PENALTY_BREAK]: "Penalty break",
  [FixturesMatchState.PENALTY_SHOOTOUT]: "Penalty shootout",
  [FixturesMatchState.FULL_TIME_AFTER_PENALTY_SHOOTOUT]: "Full time after penalty shootout",
}