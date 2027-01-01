import assert from "node:assert/strict";
import { test } from "node:test";
import { announcedPrizes } from "./announcedPrizes";

const prize = (rank: number, name: string) => ({ rank, name });

test("no prizes in the admin panel: nothing is announced", () => {
  assert.deepEqual(announcedPrizes([]), []);
  assert.deepEqual(announcedPrizes(undefined), []);
});

test("the 'Kommer snart' placeholder is not a prize", () => {
  assert.deepEqual(announcedPrizes([prize(1, "Kommer snart")]), []);
  assert.deepEqual(announcedPrizes([prize(1, " kommer SNART ")]), []);
});

test("a prize the admin has added but not named yet stays hidden", () => {
  assert.deepEqual(announcedPrizes([prize(1, "")]), []);
  assert.deepEqual(announcedPrizes([prize(1, "  ")]), []);
});

test("real prizes are shown in the order they came, without the placeholder", () => {
  const tv = prize(1, "Landsholdstrøje");
  const shirt = prize(2, "Kommer snart-plakat");
  assert.deepEqual(announcedPrizes([tv, prize(2, "Kommer snart"), shirt]), [tv, shirt]);
});
