import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications } from "../_utils/sendNotifications.ts";

/**
 * "Your prize draw is tomorrow" — sent 24 hours before a scheduled draw.
 *
 * 24h rather than an hour is deliberate: it is long enough that a lapsed member
 * can still rejoin and be entered, which is the point of telling anyone at all.
 *
 * Sent once per prize, guaranteed by stamping `draw_soon_notified_at` after a
 * successful send. Re-running the cron, or running it more often than daily, is
 * therefore harmless.
 *
 * Only eligible members are notified — `get_prize_draw_recipients` applies the
 * same membership and staff rules as `execute_due_draws()`, so nobody is told
 * about a draw they are not in.
 */

/** How far ahead of `draw_time` the heads-up goes out. */
const LEAD_HOURS = 24;

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    const now = new Date();
    const horizon = new Date(now.getTime() + LEAD_HOURS * 60 * 60 * 1000);

    /* Anything still scheduled that falls inside the window and has not been
       announced. A prize created less than 24h before its draw is caught on the
       next tick rather than missed. */
    const { data: prizes } = await supabaseAdmin
      .from("prizes")
      .select("id, title, draw_time")
      .eq("status", "scheduled")
      .is("draw_soon_notified_at", null)
      .gt("draw_time", now.toISOString())
      .lte("draw_time", horizon.toISOString())
      .order("draw_time", { ascending: true })
      .throwOnError();

    if (!prizes?.length) {
      return res.success("No prize draws due a heads-up.");
    }

    const { data: rows } = await supabaseAdmin.rpc("get_prize_draw_recipients", { _result: false }).throwOnError();
    const recipients = getRecipients(rows ?? []);

    if (!recipients.length) {
      /* Nobody to tell, but the prize is still "announced" — otherwise every
         later run would re-query it for nothing. */
      await supabaseAdmin
        .from("prizes")
        .update({ draw_soon_notified_at: new Date().toISOString() })
        .in(
          "id",
          prizes.map((p) => p.id),
        );

      return res.success("No recipients for prize draw heads-up.");
    }

    /* One prize per run keeps the message specific — naming the prize is what
       makes this worth sending. Any others are picked up on the next tick. */
    const prize = prizes[0];

    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      title: "Lodtrækningen er i morgen 🎁",
      body: `I morgen trækker vi lod om ${prize.title}. Du er automatisk med som medlem.`,
      /* No deep link on purpose. `useNotificationObserver` pushes `data.url`
         with no route guard, and the 2.12.x store builds have neither
         `/lykkehjul` (added 11 Aug 2026) nor `+not-found.native.tsx`, so a tap
         would crash them. Tapping now simply opens the app — current builds on
         the home tab, older ones on the forced-update screen. Restore the link
         once the observer ignores routes the build does not have. */
      channelId: "default",
    }));

    const result = await sendNotifications("prize_draw_soon", messages);

    await supabaseAdmin.from("prizes").update({ draw_soon_notified_at: new Date().toISOString() }).eq("id", prize.id);

    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error sending prize draw heads-up:", error);
    return res.error(message);
  }
});
