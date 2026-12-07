// Run: node --import tsx --test apps/expo-app/utils/*.test.ts   (CI runs this)
import { test } from "node:test";
import assert from "node:assert/strict";
import { FixturesMatchState } from "auth/types";
import { canSubmitGuess, didMatchStart, isGuessReadyToSave } from "./didMatchStart";

const NOW = Date.parse("2026-12-05T12:30:30Z"); // 30s after a 12:30 kickoff
const match = (state: FixturesMatchState, startsAt: string) => ({ state, starts_at: startsAt });

test("open: not started and kickoff still ahead", () => {
  assert.equal(canSubmitGuess(match(FixturesMatchState.NOT_STARTED, "2026-12-05T15:00:00Z"), NOW), true);
});

test("locked at kickoff even while the live-score job hasn't flipped the state yet", () => {
  const justKickedOff = match(FixturesMatchState.NOT_STARTED, "2026-12-05T12:30:00Z");
  assert.equal(didMatchStart(justKickedOff), false, "state alone still says 'not started'");
  assert.equal(canSubmitGuess(justKickedOff, NOW), false, "but the server would reject it");
});

test("locked exactly at kickoff (server requires starts_at > now)", () => {
  assert.equal(canSubmitGuess(match(FixturesMatchState.NOT_STARTED, "2026-12-05T12:30:30Z"), NOW), false);
});

test("postponed / TBA / delayed / suspended are not guessable (server only accepts NOT_STARTED)", () => {
  for (const state of [
    FixturesMatchState.POSTPONED,
    FixturesMatchState.TBA,
    FixturesMatchState.DELAYED,
    FixturesMatchState.SUSPENDED,
    FixturesMatchState.CANCELLED,
  ]) {
    const m = match(state, "2026-12-09T19:45:00Z");
    assert.equal(didMatchStart(m), false, `${state}: didMatchStart treats it as not started`);
    assert.equal(canSubmitGuess(m, NOW), false, `${state}: must not be sent`);
  }
});

test("live and finished matches are locked", () => {
  assert.equal(canSubmitGuess(match(FixturesMatchState.FIRST_HALF, "2026-12-05T12:30:00Z"), NOW), false);
  assert.equal(canSubmitGuess(match(FixturesMatchState.FULL_TIME, "2026-12-05T12:30:00Z"), NOW), false);
});

test("a Saturday batch keeps only what the server accepts", () => {
  const batch = [
    match(FixturesMatchState.NOT_STARTED, "2026-12-05T12:30:00Z"), // kicked off, state lagging
    match(FixturesMatchState.NOT_STARTED, "2026-12-05T15:00:00Z"),
    match(FixturesMatchState.POSTPONED, "2026-12-06T14:00:00Z"),
    match(FixturesMatchState.NOT_STARTED, "2026-12-05T17:30:00Z"),
  ];
  assert.deepEqual(
    batch.filter((m) => canSubmitGuess(m, NOW)).map((m) => m.starts_at),
    ["2026-12-05T15:00:00Z", "2026-12-05T17:30:00Z"],
  );
});

test("a half-filled guess is held back; complete guesses on open matches go", () => {
  const open = match(FixturesMatchState.NOT_STARTED, "2026-12-05T15:00:00Z");
  assert.equal(isGuessReadyToSave({ home_score: 2, away_score: 1, match: open }, NOW), true);
  assert.equal(isGuessReadyToSave({ home_score: 2, away_score: null, match: open }, NOW), false);
  assert.equal(isGuessReadyToSave({ home_score: undefined, away_score: 0, match: open }, NOW), false);
  assert.equal(isGuessReadyToSave({ home_score: 0, away_score: 0, match: open }, NOW), true, "0-0 is a real guess");
});

test("a complete guess on a kicked-off match is still held back", () => {
  const kickedOff = match(FixturesMatchState.NOT_STARTED, "2026-12-05T12:30:00Z");
  assert.equal(isGuessReadyToSave({ home_score: 1, away_score: 0, match: kickedOff }, NOW), false);
});
