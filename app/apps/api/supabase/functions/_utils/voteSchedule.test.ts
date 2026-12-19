import { assertEquals } from "jsr:@std/assert@1";
import { isVoteDay, nextCopenhagenMidnight, pickRoundToOpen } from "./voteSchedule.ts";

Deno.test("Monday in Copenhagen starts at 00:00 local, not UTC", () => {
  assertEquals(isVoteDay(new Date("2026-12-13T22:59:00Z")), false); // Sun 23:59 CET
  assertEquals(isVoteDay(new Date("2026-12-13T23:00:00Z")), true); //  Mon 00:00 CET
  assertEquals(isVoteDay(new Date("2026-12-14T22:59:00Z")), true); //  Mon 23:59 CET
  assertEquals(isVoteDay(new Date("2026-12-14T23:00:00Z")), false); // Tue 00:00 CET
  assertEquals(isVoteDay(new Date("2027-05-09T22:00:00Z")), true); //  Mon 00:00 CEST (summer)
});

Deno.test("closes at Tuesday 00:00 Copenhagen, winter and summer", () => {
  assertEquals(nextCopenhagenMidnight(new Date("2026-12-13T23:00:00Z")).toISOString(), "2026-12-14T23:00:00.000Z");
  assertEquals(nextCopenhagenMidnight(new Date("2026-12-14T20:00:00Z")).toISOString(), "2026-12-14T23:00:00.000Z");
  assertEquals(nextCopenhagenMidnight(new Date("2027-05-09T22:30:00Z")).toISOString(), "2027-05-10T22:00:00.000Z");
  // Monday right after the spring-forward weekend (29 Mar 2027).
  assertEquals(nextCopenhagenMidnight(new Date("2027-03-29T08:00:00Z")).toISOString(), "2027-03-29T22:00:00.000Z");
});

const round = (number: number, firstKickoff: string, closes: string | null = null) => ({
  id: `r${number}`, number, player_vote_closes_at: closes, fixtures_matches: [{ starts_at: firstKickoff }],
});
const MON = new Date("2026-12-14T08:00:00Z");

Deno.test("opens the weekend's round, even with a Monday-night match still to play", () => {
  assertEquals(pickRoundToOpen([round(16, "2026-12-19T12:30:00Z"), round(15, "2026-12-12T15:00:00Z"),
    round(14, "2026-12-05T15:00:00Z", "2026-12-08T01:35:00Z")], MON)?.number, 15);
});

Deno.test("never reopens or falls back to an older round", () => {
  // Latest started round already voted → nothing (an older unvoted midweek round is skipped).
  assertEquals(pickRoundToOpen([round(15, "2026-12-12T15:00:00Z", "2026-12-14T23:00:00Z"),
    round(14, "2026-12-09T19:30:00Z")], MON), null);
  // Nothing has kicked off (e.g. international break) → nothing.
  assertEquals(pickRoundToOpen([round(16, "2026-12-19T12:30:00Z")], MON), null);
  assertEquals(pickRoundToOpen([{ ...round(16, "x"), fixtures_matches: [] }], MON), null);
});
