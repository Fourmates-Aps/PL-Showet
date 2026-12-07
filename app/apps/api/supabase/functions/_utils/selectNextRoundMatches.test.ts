import { assertEquals } from "jsr:@std/assert@1";
import type { SportmonksMatch } from "../_types/sportmonks.types.ts";
import { selectNextRoundMatches } from "./selectNextRoundMatches.ts";

const ts = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

/** Only the fields the selector reads matter; the rest is filler for the type. */
const fixture = (id: number, roundId: number | null, kickoffIso: string): SportmonksMatch => ({
  id,
  round_id: roundId,
  starting_at: kickoffIso.replace("T", " ").replace("Z", ""),
  starting_at_timestamp: ts(kickoffIso),
  sport_id: 1, league_id: 8, season_id: 28083, stage_id: 1, group_id: null, aggregate_id: null,
  state_id: 1, venue_id: null, name: `fixture ${id}`, result_info: null, leg: "1/1", details: null,
  length: 90, placeholder: false, has_odds: false, has_premium_odds: false, participants: [], scores: [],
} as unknown as SportmonksMatch);

const NOW = new Date("2026-12-06T23:54:00Z"); // Sunday night, right after round 14 ended
const none = new Set<number>();

/** A 10-game matchweek Sat→Mon, with the Monday game on day 8 of a 7-day window. */
const matchweek15 = [
  ...Array.from({ length: 6 }, (_, i) => fixture(1500 + i, 15, "2026-12-12T15:00:00Z")),
  ...Array.from({ length: 3 }, (_, i) => fixture(1510 + i, 15, "2026-12-13T14:00:00Z")),
  fixture(1520, 15, "2026-12-14T20:00:00Z"), // Monday night — outside a Dec 7..13 window
];
const matchweek16 = Array.from({ length: 10 }, (_, i) => fixture(1600 + i, 16, "2026-12-19T15:00:00Z"));

Deno.test("keeps a whole matchweek even when a game falls past the old 7-day edge", () => {
  const r = selectNextRoundMatches([...matchweek15, ...matchweek16], { knownSportmonksIds: none, now: NOW });
  assertEquals(r.kind, "round");
  if (r.kind !== "round") return;
  assertEquals(r.roundId, 15);
  assertEquals(r.matches.length, 10, "all 10 games of matchweek 15, Monday game included");
  assertEquals(r.matches.some((m) => m.id === 1520), true);
});

Deno.test("never merges the following matchweek into the next round", () => {
  const r = selectNextRoundMatches([...matchweek16, ...matchweek15], { knownSportmonksIds: none, now: NOW });
  if (r.kind !== "round") throw new Error("expected a round");
  assertEquals(r.matches.every((m) => m.round_id === 15), true);
});

Deno.test("returns matches sorted by kickoff so fixtures[0] is the earliest", () => {
  const shuffled = [...matchweek15].reverse();
  const r = selectNextRoundMatches(shuffled, { knownSportmonksIds: none, now: NOW });
  if (r.kind !== "round") throw new Error("expected a round");
  const kickoffs = r.matches.map((m) => m.starting_at_timestamp);
  assertEquals(kickoffs, [...kickoffs].sort((a, b) => a - b));
});

Deno.test("a stored, rescheduled game from an older round cannot hijack the next round", () => {
  const postponed = fixture(1399, 13, "2026-12-09T19:45:00Z"); // midweek, earliest, but already stored
  const r = selectNextRoundMatches([postponed, ...matchweek15], { knownSportmonksIds: new Set([1399]), now: NOW });
  if (r.kind !== "round") throw new Error("expected a round");
  assertEquals(r.roundId, 15);
});

Deno.test("an already-created round is not created again", () => {
  const known = new Set(matchweek15.map((m) => m.id));
  const r = selectNextRoundMatches([...matchweek15, ...matchweek16], { knownSportmonksIds: known, now: NOW });
  if (r.kind !== "round") throw new Error("expected a round");
  assertEquals(r.roundId, 16);
});

Deno.test("nothing upcoming → none (no error spam during breaks)", () => {
  assertEquals(selectNextRoundMatches([], { knownSportmonksIds: none, now: NOW }).kind, "none");
  const past = [fixture(1, 14, "2026-12-06T16:30:00Z")];
  assertEquals(selectNextRoundMatches(past, { knownSportmonksIds: none, now: NOW }).kind, "none");
});

Deno.test("no round_id from Sportmonks → caller falls back to the date heuristic", () => {
  const r = selectNextRoundMatches([fixture(9, null, "2026-12-12T15:00:00Z")], { knownSportmonksIds: none, now: NOW });
  assertEquals(r.kind, "no-round-info");
});
