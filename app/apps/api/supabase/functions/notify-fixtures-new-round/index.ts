import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { Tables } from "../_types/database.types.ts";
import { ExpoPushMessage, fixturesRoundsUpdateSchema } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications } from "../_utils/sendNotifications.ts";

const constructMessage = (round: Tables<"fixtures_rounds">) => {
  const messages: Pick<ExpoPushMessage, "title" | "body">[] = [
    {
      title: "Her er en god nyhed! 😍",
      body: "Den nye Fixtures-runde er gjort klar. Hop ind og sæt dine bud",
    },
    {
      title: "Den nye runde er åben ✅",
      body: "Undgå weekendstress og faretruende deadlines. Smid dine bud i Fixtures nu.",
    },
    {
      title: "*Banke banke på* 🚪",
      body: "Har du et par minutter til overs? I så fald, ville vi bare sige at du kan sætte dine Fixtures fra nu af!",
    },
    {
      title: "Psst... Ny runde klar 👀",
      body: "Kom ind og sæt dine bud med det samme!",
    },
  ];

  const remainder = round.number % messages.length;
  return messages[remainder];
}

Deno.serve(async (req) => {
  try { 
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    const requestBody = await req.json();
    const { record: round, old_record: oldRound } = fixturesRoundsUpdateSchema.parse(requestBody);

    if (round.number === 1) {
      return res.success("Round number is 1, so we will not send new round notification from here. Should instead send a new season notification.");
    }

    if (oldRound.published || !round.published) {
      return res.success("No new round to notify about");
    }

    const { data: rows } = await supabaseAdmin
      .rpc("get_user_ids_for_new_round")
      .throwOnError();

    const recipients = getRecipients(rows);
  
    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      data: {
        url: `/fixtures`,
      },
      channelId: "default",
      ...constructMessage(round),
    }));

    return await sendNotifications("fixtures_new_round", messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error sending notifications:", error);
    return res.error(new Error(message));
  }
});
