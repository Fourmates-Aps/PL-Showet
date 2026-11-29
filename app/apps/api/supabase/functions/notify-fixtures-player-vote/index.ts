// Push every (opted-in) member when a Player-of-the-Week vote opens. Called by
// the admin "Open vote" action; cron-guarded like the other notify functions.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications } from "../_utils/sendNotifications.ts";

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    // { phase: "open" | "close" } — defaults to "open".
    let phase: "open" | "close" = "open";
    try {
      const body = await req.json();
      if (body?.phase === "close") phase = "close";
    } catch {
      /* no body */
    }

    const copy =
      phase === "close"
        ? { title: "Ugens spiller er kåret 🏆", body: "Afstemningen er lukket – se hvem der blev ugens spiller!", url: "/karinger" }
        : { title: "Ugens spiller 🏆", body: "Afstemningen er åben! Stem på ugens spiller – du har 24 timer.", url: "/hairplant/player-of-the-week" };

    // get_user_ids_for_player_vote is new; not in the generated edge types yet.
    const { data: rows } = await supabaseAdmin
      .rpc("get_user_ids_for_player_vote" as never)
      .throwOnError();

    const recipients = getRecipients((rows ?? []) as never);

    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      data: {
        url: copy.url,
      },
      channelId: "default",
      title: copy.title,
      body: copy.body,
    }));

    // "fixtures_player_vote" is a new notifications column; cast past the stale
    // edge types (the value is only logged as text in notifications_logs).
    return await sendNotifications("fixtures_player_vote" as never, messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error sending player-vote notifications:", error);
    return res.error(new Error(message));
  }
});
