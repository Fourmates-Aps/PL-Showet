import type { SportmonksMatch } from "../_types/sportmonks.types.ts";

export type NextRoundSelection =
  /** No upcoming fixture we don't already store — nothing to create yet. */
  | { kind: "none" }
  /** Fixtures exist but Sportmonks sent no `round_id`; caller falls back to the date-window heuristic. */
  | { kind: "no-round-info" }
  /** The next matchweek, sorted by kickoff (earliest first). */
  | { kind: "round"; roundId: number; matches: SportmonksMatch[] };

/**
 * Pick the fixtures of the NEXT matchweek from an upcoming window, grouped by
 * Sportmonks `round_id`.
 *
 * Why: the old heuristic counted fixtures in a rolling 7-day window and needed
 * 10–13 of them. A Premier League matchweek is exactly 10 games, so whenever one
 * game fell on day 8 (a Monday-night game, a dense December) the count dropped
 * to 9, the window widened to 14 days, swallowed the following matchweek too
 * (>13), and round creation failed with "No matches found". Grouping by the
 * matchweek id never splits or merges rounds, whatever the dates.
 *
 * Fixtures we already store (a postponed game of an older round, rescheduled
 * into this window) are ignored so they can't hijack the "earliest" slot.
 */
export const selectNextRoundMatches = (
  matches: SportmonksMatch[],
  { knownSportmonksIds, now }: { knownSportmonksIds: ReadonlySet<number>; now: Date },
): NextRoundSelection => {
  const unknown = matches.filter((m) => !knownSportmonksIds.has(m.id));
  if (unknown.length === 0) return { kind: "none" };

  const withRound = unknown.filter((m) => m.round_id != null);
  if (withRound.length === 0) return { kind: "no-round-info" };

  const nowSeconds = now.getTime() / 1000;
  const byKickoff = [...withRound].sort((a, b) => a.starting_at_timestamp - b.starting_at_timestamp);
  const next = byKickoff.find((m) => m.starting_at_timestamp > nowSeconds);
  if (!next) return { kind: "none" };

  const roundId = next.round_id as number;
  return { kind: "round", roundId, matches: byKickoff.filter((m) => m.round_id === roundId) };
};
