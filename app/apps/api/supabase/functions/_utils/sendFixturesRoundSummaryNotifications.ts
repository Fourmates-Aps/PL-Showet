import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { Tables } from "../_types/database.types.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "./getRecipients.ts";
import { sendNotifications } from "./sendNotifications.ts";
import { handleError } from "./handleError.ts";

const constructMessage = () => {
  const dateOfTheMonth = new Date().getDate();

  const messages: Pick<ExpoPushMessage, "title" | "body">[] = [
    {
      title: "Se hvordan din runde gik! 🧔🏻‍♂️",
      body: "Jonatan har siddet med kuglerammen og talt sammen.",
    },
    {
      title: "Smid alt hvad du har i hænderne! 🏃",
      body: "Her er resultatet af din Fixtures-runde!",
    },
    {
      title: "Tør du? 🫣",
      body: "Fixtures-runden er færdig og vi har resultatet klar til dig. Hvis du tør...",
    },
    {
      title: "Alt over 2 er blær",
      body: "Men mon ikke at du har skrabet lidt flere point sammen i denne Fixtures-runde? Kom ind og se din samlede score",
    },
    {
      title: "Succes 🥇 eller skændsel ☹️?",
      body: "Her er opsummeringen af din Fixtures-runde. Tjek hvordan det gik!",
    },
  ];

  const remainder = dateOfTheMonth % messages.length;
  return messages[remainder];
}

export const sendFixturesRoundSummaryNotifications = async (latestRound: Pick<Tables<"fixtures_rounds">, "season_id" | "number"> | null) => {
  try {
    if (!latestRound) {
      handleError("No latest round to send notifications for");
    }

    const { data: rows } = await supabaseAdmin
      .rpc("get_user_ids_for_round_summary", { _season_id: latestRound.season_id, _round_number: latestRound.number })
      .throwOnError();

    const recipients = getRecipients(rows);
  
    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      data: {
        url: `/fixtures`,
      },
      ...constructMessage(),
      channelId: "default",
    }));

    await sendNotifications("fixtures_round_summary", messages);
  } catch (error) {
    handleError("Error sending fixtures round summary notifications:", error);
  }
};
