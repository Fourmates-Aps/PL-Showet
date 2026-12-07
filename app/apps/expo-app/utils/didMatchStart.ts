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

/**
 * Can a guess for this match still be saved? Mirrors the server rule exactly
 * (RLS + skip_closed_match_submission): NOT_STARTED *and* kickoff still ahead.
 *
 * `didMatchStart` only looks at `state`, which lags at kickoff (the live-score job
 * runs once a minute and Sportmonks is slow to flip), and it treats POSTPONED /
 * TBA / DELAYED as "not started" — but the server rejects those. Sending such a
 * row used to fail the user's whole save, so gate guessing on this instead.
 */
export const canSubmitGuess = (match: Pick<FixturesMatch, "state" | "starts_at">, now: number = Date.now()) =>
  match.state === FixturesMatchState.NOT_STARTED && new Date(match.starts_at).getTime() > now;

export const didMatchFinish = (match: Pick<FixturesMatch, "state">) => [
  FixturesMatchState.FULL_TIME,
  FixturesMatchState.FULL_TIME_AFTER_PENALTY_SHOOTOUT,
  FixturesMatchState.FINISHED_AFTER_EXTRA_TIME,
].includes(match.state);

/**
 * Is this guess ready to be saved? Both scores filled in AND the match still open.
 * A half-filled guess (one score missing) violates NOT NULL on the server and used
 * to fail the user's whole save, so it waits until both scores are entered.
 */
export const isGuessReadyToSave = (
  guess: { home_score: number | null | undefined; away_score: number | null | undefined; match: Pick<FixturesMatch, "state" | "starts_at"> },
  now: number = Date.now(),
) => guess.home_score != null && guess.away_score != null && canSubmitGuess(guess.match, now);
