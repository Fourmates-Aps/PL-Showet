// Run: node --import tsx --test apps/expo-app/utils/*.test.ts   (CI runs this)
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickPlayerVoteRound, type VoteRoundRow } from "./pickPlayerVoteRound";

const NOW = Date.parse("2026-12-07T01:30:00Z");
const round = (id: string, open: boolean, closesAt: string | null, candidates = 590): VoteRoundRow => ({
  id,
  player_vote_open: open,
  player_vote_closes_at: closesAt,
  candidates,
});

// The production state on 2026-12-07.
const r12 = round("r12", false, "2026-11-30T18:28:14Z", 590);
const r13 = round("r13", false, "2026-12-04T21:53:17Z", 591);
const r14 = round("r14", true, "2026-12-07T18:22:15Z", 592);
const r15 = round("r15", false, null, 0); // just created, no vote yet

test("picks the open round 14 (the incident: app showed round 13 as closed)", () => {
  assert.deepEqual(pickPlayerVoteRound([r15, r14, r13, r12], NOW), {
    roundId: "r14",
    open: true,
    closesAt: "2026-12-07T18:22:15Z",
  });
});

test("order of the input doesn't matter", () => {
  assert.equal(pickPlayerVoteRound([r12, r13, r15, r14], NOW)?.roundId, "r14");
});

test("after the window passes, shows round 14's result as closed", () => {
  const later = Date.parse("2026-12-07T18:23:00Z");
  assert.deepEqual(pickPlayerVoteRound([r15, r14, r13, r12], later), {
    roundId: "r14",
    open: false,
    closesAt: "2026-12-07T18:22:15Z",
  });
});

test("a round without candidates is never picked", () => {
  const stray = round("x", true, "2026-12-08T00:00:00Z", 0);
  assert.equal(pickPlayerVoteRound([stray, r13], NOW)?.roundId, "r13");
});

test("open vote without a closing time still counts as open", () => {
  assert.deepEqual(pickPlayerVoteRound([round("m", true, null), r13], NOW), { roundId: "m", open: true, closesAt: null });
});

test("new season: round 1 beats last season's round 38 (vote window, not round number)", () => {
  const old38 = round("old-38", false, "2026-05-25T18:00:00Z");
  const new1 = round("new-1", false, "2026-08-20T18:00:00Z");
  assert.equal(pickPlayerVoteRound([old38, new1], NOW)?.roundId, "new-1");
});

test("nothing voted yet → null", () => {
  assert.equal(pickPlayerVoteRound([r15], NOW), null);
  assert.equal(pickPlayerVoteRound([], NOW), null);
});
