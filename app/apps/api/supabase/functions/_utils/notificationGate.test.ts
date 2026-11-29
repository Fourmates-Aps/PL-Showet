import { assertEquals } from "jsr:@std/assert@1";
import { CATEGORY_OF, decideSend } from "./notificationGate.ts";

const ALL_ON = { fixtures: true, player_vote: true, prize_draw: true, quiz: true };

Deno.test("every gated type maps to the expected category", () => {
  assertEquals(CATEGORY_OF["fixtures_before_match_start"], "fixtures");
  assertEquals(CATEGORY_OF["fixtures_deadline"], "fixtures");
  assertEquals(CATEGORY_OF["fixtures_new_round"], "fixtures");
  assertEquals(CATEGORY_OF["fixtures_player_vote"], "player_vote");
  assertEquals(CATEGORY_OF["prize_draw_soon"], "prize_draw");
  assertEquals(CATEGORY_OF["prize_draw_result"], "prize_draw");
  assertEquals(CATEGORY_OF["quiz"], "quiz");
});

Deno.test("all gated types send when their category is enabled", () => {
  for (const type of Object.keys(CATEGORY_OF)) {
    assertEquals(decideSend(type, ALL_ON), { send: true, reason: "enabled" });
  }
});

Deno.test("a disabled category suppresses its types", () => {
  assertEquals(decideSend("quiz", { ...ALL_ON, quiz: false }), {
    send: false,
    reason: "category_disabled",
  });
  assertEquals(decideSend("fixtures_player_vote", { ...ALL_ON, player_vote: false }), {
    send: false,
    reason: "category_disabled",
  });
});

Deno.test("fail-closed: missing settings suppresses a GATED type", () => {
  assertEquals(decideSend("prize_draw_soon", null), {
    send: false,
    reason: "setting_missing",
  });
});

Deno.test("fail-closed: a PARTIAL map missing this category suppresses it", () => {
  // prize_draw row absent from the map → must not fall through to send.
  const partial = { fixtures: true, player_vote: true, quiz: true } as never;
  assertEquals(decideSend("prize_draw_soon", partial), {
    send: false,
    reason: "setting_missing",
  });
});

Deno.test("prototype keys are NOT gated types", () => {
  for (const type of ["constructor", "toString", "hasOwnProperty"]) {
    assertEquals(decideSend(type, null), { send: true, reason: "ungated" });
  }
});

Deno.test("ungated types ALWAYS send — even with null settings (never silently killed)", () => {
  // Types that exist in the notifications schema but are NOT part of the 4 toggles.
  for (const type of ["fixtures_correct_result", "fixtures_round_summary", "new_episode", "promotional"]) {
    assertEquals(decideSend(type, ALL_ON), { send: true, reason: "ungated" });
    assertEquals(decideSend(type, null), { send: true, reason: "ungated" });
  }
});

Deno.test("a never-seen type is treated as ungated (sent), not suppressed", () => {
  assertEquals(decideSend("brand_new_future_type", null), { send: true, reason: "ungated" });
});
