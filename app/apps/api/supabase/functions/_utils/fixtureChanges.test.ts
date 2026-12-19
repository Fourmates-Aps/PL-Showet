import { assertEquals } from "jsr:@std/assert@1";
import { selectFixtureChanges } from "./fixtureChanges.ts";

const row = (o: Partial<{ home_score: number; away_score: number; state: number }> = {}) => ({
  sportmonks_id: 19722046, home: "MCI", away: "HUL", home_score: 3, away_score: 1, state: 5,
  starts_at: "2026-12-19T15:00:00+00:00", ...o,
});
const fx = (o: Partial<{ home_score: number; away_score: number; state: number }> = {}) => ({
  id: "m1", round_id: "r1", sportmonks_id: 19722046, home: "MCI", away: "HUL", home_score: 3, away_score: 1,
  state: 5, starts_at: "2026-12-19 15:00:00", ...o,
});

Deno.test("late Sportmonks correction on a finished match is written, without re-sending pushes", () => {
  const { changed, justFinished } = selectFixtureChanges([row()], [fx({ home_score: 2 })]);
  assertEquals(changed.map((f) => f.home_score), [2]);
  assertEquals(justFinished, []);
});

Deno.test("unchanged finished match: nothing written, nothing sent", () => {
  // Same kick-off in a different string format must not count as a change.
  assertEquals(selectFixtureChanges([row()], [fx()]), { changed: [], justFinished: [] });
});

Deno.test("match reaching full time is written and congratulated once", () => {
  const live = selectFixtureChanges([row({ state: 3 })], [fx()]);
  assertEquals([live.changed.length, live.justFinished.length], [1, 1]);
});

Deno.test("live score change is written, no push yet", () => {
  const r = selectFixtureChanges([row({ state: 3, home_score: 2 })], [fx({ state: 3 })]);
  assertEquals([r.changed.length, r.justFinished.length], [1, 0]);
});

Deno.test("a real kick-off move is written", () => {
  const r = selectFixtureChanges([{ ...row({ state: 1 }) }], [{ ...fx({ state: 1 }), starts_at: "2026-12-19 17:30:00" }]);
  assertEquals(r.changed.length, 1);
});
