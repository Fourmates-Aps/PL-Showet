import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications } from "../_utils/sendNotifications.ts";

/**
 * "The draw is done" — sent once a prize has been drawn.
 *
 * Two messages for one event, in a single send:
 *   the winner  → "you won", addressed to them
 *   every other eligible member → "the winner has been found"
 *
 * Non-members are never included: they were not in the draw, so there is no
 * result to tell them about. (`get_prize_draw_recipients` enforces that.)
 *
 * The winner is matched by `user_id`, not by name, and their own device may hold
 * several tokens — every one of them gets the winner message rather than the
 * generic one, so they never hear about "the winner" when the winner is them.
 *
 * Sent once per prize, guaranteed by `result_notified_at`.
 */

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    const { data: prizes } = await supabaseAdmin
      .from("prizes")
      .select("id, title")
      .eq("status", "completed")
      .is("result_notified_at", null)
      .order("draw_time", { ascending: true })
      .throwOnError();

    if (!prizes?.length) {
      return res.success("No drawn prizes awaiting a result notification.");
    }

    const prize = prizes[0];

    /* The winner comes from the draw result, which `execute_due_draws()` writes
       in the same transaction that completes the prize. */
    const { data: result } = await supabaseAdmin
      .from("draw_results_public")
      .select("winner_user_id, winner_name")
      .eq("prize_id", prize.id)
      .maybeSingle();

    const stamp = async () =>
      await supabaseAdmin.from("prizes").update({ result_notified_at: new Date().toISOString() }).eq("id", prize.id);

    const { data: rows } = await supabaseAdmin.rpc("get_prize_draw_recipients", { _result: true }).throwOnError();
    const recipients = getRecipients(rows ?? []);

    if (!recipients.length) {
      await stamp();
      return res.success("No recipients for prize draw result.");
    }

    const winnerId = result?.winner_user_id ?? null;

    const messages = recipients.map((recipient): ExpoPushMessage => {
      const isWinner = !!winnerId && recipient.user_id === winnerId;

      return {
        to: recipient.token,
        title: isWinner ? "Du har vundet! 🎉" : "Vinderen er fundet 🎁",
        body: isWinner
          ? `Du har vundet ${prize.title}. Vi kontakter dig med detaljerne.`
          : `Lodtrækningen om ${prize.title} er afgjort. Se hvem der vandt.`,
        /* No deep link on purpose. `useNotificationObserver` pushes `data.url`
           with no route guard, and the 2.12.x store builds have neither
           `/lykkehjul` (added 11 Aug 2026) nor `+not-found.native.tsx`, so a tap
           would crash them. Tapping now simply opens the app — current builds on
           the home tab, older ones on the forced-update screen. Restore the link
           once the observer ignores routes the build does not have. */
        channelId: "default",
      };
    });

    const sent = await sendNotifications("prize_draw_result", messages);

    await stamp();

    return sent;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error sending prize draw result:", error);
    return res.error(message);
  }
});
