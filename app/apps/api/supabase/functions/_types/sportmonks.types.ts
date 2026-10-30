import { z } from "npm:zod";

const SportmonksMatchStateSchema = z.enum({
  NOT_STARTED: 1,
  FIRST_HALF: 2,
  HALF_TIME: 3,
  SECOND_HALF: 22,
  FULL_TIME: 5,
  BREAK: 4,
  INPLAY_EXTRA_TIME: 6,
  EXTRA_TIME_BREAK: 21,
  FINISHED_AFTER_EXTRA_TIME: 7,
  PENALTY_BREAK: 25,
  PENALTY_SHOOTOUT: 9,
  FULL_TIME_AFTER_PENALTY_SHOOTOUT: 8,
  SUSPENDED: 11,
  DELAYED: 16,
  TBA: 13,
  CANCELLED: 12,
  POSTPONED: 10,
  WALKOVER: 14,
});

// Only `short_code` and `meta.location` are consumed (see getParticipants). The
// rest is decorative Sportmonks metadata the app never reads — and Sportmonks
// returns null for several of these on some clubs (e.g. `founded`/`venue_id` on
// newly promoted teams). Requiring them as non-null made one null field reject
// the ENTIRE response, so `parseMatches` threw and round generation (and the
// match-state `update` function) aborted every run. Keep the consumed fields
// strict; make everything else nullish so unused metadata can never abort a run.
export const SportmonksMatchParticipantsSchema = z.object({
  sport_id: z.number().nullish(),
  country_id: z.number().nullish(),
  venue_id: z.number().nullish(),
  gender: z.string().nullish(),
  name: z.string().nullish(),
  short_code: z.string().nullable(),
  image_path: z.string().nullish(),
  founded: z.number().nullish(),
  type: z.string().nullish(),
  placeholder: z.boolean().nullish(),
  last_played_at: z.string().nullish(),
  meta: z.object({
    location: z.string(),
  }),
});

export const SportmonksMatchScoreSchema = z.object({
  id: z.number(),
  fixture_id: z.number(),
  type_id: z.number(),
  participant_id: z.number(),
  score: z.object({
    goals: z.number(),
    participant: z.string(),
  }),
  description: z.string(),
});


export const SportmonksMatchSchema = z.object({
  id: z.number(),
  sport_id: z.number(),
  league_id: z.number(),
  season_id: z.number(),
  stage_id: z.number(),
  group_id: z.number().nullable(),
  aggregate_id: z.number().nullable(),
  round_id: z.number().nullable(),
  state_id: SportmonksMatchStateSchema,
  venue_id: z.number().nullable(),
  name: z.string(),
  starting_at: z.string().nullable(),
  result_info: z.string().nullable(),
  leg: z.string(),
  details: z.string().nullable(),
  length: z.number().nullable(),
  placeholder: z.boolean(),
  has_odds: z.boolean(),
  has_premium_odds: z.boolean(),
  starting_at_timestamp: z.number(),
  participants: z.array(SportmonksMatchParticipantsSchema),
  scores: z.array(SportmonksMatchScoreSchema),
});

export type SportmonksMatchParticipants = z.infer<typeof SportmonksMatchParticipantsSchema>;
export type SportmonksMatch = z.infer<typeof SportmonksMatchSchema>;

export type SportmonksMatchScore = {
  description: string;
  score: {
    participant: string;
    goals: number;
  };
}

export enum SportmonksMatchState {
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
  WALKOVER = 14,
}

export const SportmonksMatchesApiResponseSchema = z.object({
  data: z.array(SportmonksMatchSchema)
});
