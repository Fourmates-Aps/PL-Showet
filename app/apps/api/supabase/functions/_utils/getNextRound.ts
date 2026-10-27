import { Tables } from "../_types/database.types.ts";
import { NextRoundProps } from "../_types/nextRoundProps.ts";
import { SportmonksMatch } from "../_types/sportmonks.types.ts";
import { fetchMatchesByDateRange } from "./fetchMatchesByDateRange.ts";
import { ActiveSeason } from "./getActiveSeason.ts";
import { ActiveTournament } from "./getActiveTournament.ts";
import { LatestRound } from "./getLatestRound.ts";
import { handleError } from "./handleError.ts";
import { incrementDateByDays } from "./incrementDateByDays.ts";
import { incrementDateBySeconds } from "./incrementDateBySeconds.ts";
import { isBetween } from "./isBetween.ts";
import { didMatchFinish } from "./didMatchFinish.ts";

/* Number of days to extend the date range if no matches are found */
const DEFAULT_ROUND_INTERVAL = 7;

/* Number of times to extend the date range if no matches are found (including the initial round) */
const MAX_DEPTH = 3;

interface GetNextRoundProps {
  latestRound: LatestRound;
  tournament: ActiveTournament;
  season: ActiveSeason;
}

interface GetNextRoundResponse {
  matches: SportmonksMatch[];
  round: Omit<NextRoundProps, "starts_at">;
};

export const getNextRound = async ({ latestRound, season, tournament }: GetNextRoundProps, depth = 1): Promise<GetNextRoundResponse | undefined> => {
  const round = latestRound ?? getFallbackRound(season);

  const interval = tournament.round_interval ?? DEFAULT_ROUND_INTERVAL;
  const minMatchesPerRound = tournament.min_matches_per_round ?? 4;
  const maxMatchesPerRound = tournament.max_matches_per_round ?? 14;

  const latestMatch = getLatestMatch(latestRound);
  const currentDate = new Date();

  if (!latestMatch) {
    handleError("[getNextRound]: No latest match found");
  }

  if (!didMatchFinish(latestMatch)) {
    return;
  }

  const startDate = incrementDateByDays(currentDate, 1);
  const endDate = incrementDateByDays(currentDate, interval * depth);

  const matches = await fetchMatchesByDateRange({ startDate, endDate, seasonSportmonksId: season.sportmonks_id });

  const numberOfMatches = matches.length;

  if (!isBetween(numberOfMatches, minMatchesPerRound, maxMatchesPerRound)) {
    
    if (depth > 0.5 && depth <= MAX_DEPTH) {
      /* Only halve depth on first iteration to prevent infinite recursion */
      const shouldHalveDepth = numberOfMatches > maxMatchesPerRound && depth === 1;

      /* If there are too many matches, for example during Christmas time, we halve the depth */
      const newDepth = shouldHalveDepth ? depth / 2 : depth + 1;

      return await getNextRound({ latestRound, season, tournament }, newDepth);
    }

    handleError("[getNextRound]: No matches found within given date range");
  }

  const id = crypto.randomUUID();

  return { 
    matches,
    round: {
      id,
      season_id: season.id,
      number: round.number + 1,
      ends_at: endDate.toISOString(),
    }
  };
};

type BaseRoundProps = Pick<Tables<"fixtures_rounds">, "starts_at" | "ends_at" | "number">;

const getFallbackRound = (season: GetNextRoundProps["season"]): BaseRoundProps => {
  const starts_at = incrementDateByDays(season.created_at, -7).toISOString();
  const ends_at = incrementDateBySeconds(season.created_at, -1).toISOString();

  return {
    starts_at,
    ends_at,
    number: 0,
  }
}

const getLatestMatch = (latestRound: LatestRound) => {
  if (!latestRound?.matches || latestRound.matches.length === 0) return undefined;
  // Order matches by starts_at ascending and return the latest one
  const sortedMatches = [...latestRound.matches].sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime());
  return sortedMatches[0];
}