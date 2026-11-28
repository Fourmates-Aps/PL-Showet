// DEV/TEST ONLY: send one test push of a chosen category to a SINGLE email, routed
// through the real sendNotifications() gate — so it verifies the per-category
// kill-switch end to end (ON = delivered, OFF = suppressed) without ever touching
// any other member. Never used in production flows. Cron-guarded.
//
// Body: { category: "fixtures" | "player_vote" | "prize_draw" | "quiz", email: string }
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications, NotificationType } from "../_utils/sendNotifications.ts";

type Category = "fixtures" | "player_vote" | "prize_draw" | "quiz";

// A representative notification TYPE per category — this is what the gate keys on.
const TYPE_OF: Record<Category, NotificationType> = {
  fixtures: "fixtures_new_round" as NotificationType,
  player_vote: "fixtures_player_vote" as NotificationType,
  prize_draw: "prize_draw_soon" as NotificationType,
  quiz: "quiz" as NotificationType,
};

const COPY: Record<Category, { title: string; body: string; url: string }> = {
  fixtures: { title: "Test: Fixtures 🗓️", body: "Testbesked for Fixtures-kategorien.", url: "/fixtures" },
  player_vote: { title: "Test: Ugens spiller 🏆", body: "Testbesked for Ugens spiller-kategorien.", url: "/hairplant/player-of-the-week" },
  prize_draw: { title: "Test: Lodtrækning 🎁", body: "Testbesked for Lodtrækning-kategorien.", url: "/wheel" },
  quiz: { title: "Test: Quiz 🧠", body: "Testbesked for Quiz-kategorien.", url: "/quiz" },
};

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    let category: Category | undefined;
    let email: string | undefined;
    try {
      const body = await req.json();
      category = body?.category;
      email = body?.email;
    } catch {
      /* no body */
    }

    if (!category || !TYPE_OF[category]) {
      return res.error(new Error("Invalid or missing `category` (fixtures|player_vote|prize_draw|quiz)"), 400);
    }
    if (!email) {
      return res.error(new Error("Missing `email` — this endpoint only ever targets one address"), 400);
    }

    // Resolve ONLY this email's push tokens. No all-members path exists here.
    const { data: rows } = await supabaseAdmin
      .rpc("get_push_tokens_for_email" as never, { _email: email } as never)
      .throwOnError();

    const recipients = getRecipients((rows ?? []) as never);
    console.log(`notify-test: category=${category} email=${email} tokens=${recipients.length}`);

    if (recipients.length === 0) {
      return res.success(JSON.stringify({ message: "No push tokens for that email", category, email, sent: 0 }));
    }

    const copy = COPY[category];
    const messages = recipients.map((r): ExpoPushMessage => ({
      to: r.token,
      data: { url: copy.url },
      channelId: "default",
      title: copy.title,
      body: copy.body,
    }));

    // Routed through the gate: a disabled category returns a "suppressed" result.
    return await sendNotifications(TYPE_OF[category], messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("notify-test error:", error);
    return res.error(new Error(message));
  }
});
