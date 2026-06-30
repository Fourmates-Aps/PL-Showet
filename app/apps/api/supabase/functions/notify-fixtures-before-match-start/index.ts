import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications } from "../_utils/sendNotifications.ts";

const constructMessage = (quotient: number) => {
  const messages = [
    {
      title: "Ding ding! 🛎️",
      body: "15 minutter til kampstart, og dine Fixtures mangler! Sæt dem nu!"
    },
    {
      title: "15 minutter tilbage! 🕒",
      body: "Skynd dig ind og sæt dine Fixtures",
    },
    {
      title: "Hej! Jonatan her! 🧔🏻‍♂️",
      body: "Du har glemt at sætte dine Fixtures! Kun 15 minutter tilbage – sæt dem nu! 👋"
    },
    {
      title: "Dit bud mangler! 📝",
      body: "Du har et kvarter til at sætte dine Fixtures – skynd dig!"
    },
    {
      title: "Noget du har glemt? 🤔",
      body: "Du har et kvarter til at sætte dine manglende Fixtures – skynd dig!"
    },
    {
      title: "Så er det nu! 😎",
      body: "Om 15 minutter går det løs! Dine manglende Fixtures skal sættes nu! 🔥"
    },
    {
      title: "Tik tak tik tak... ⏳",
      body: "Kun 15 minutter tilbage! Dine Fixtures er ikke sat – fix det nu!"
    },
    {
      title: "Hej! Clark her! 🧔🏾‍♂️",
      body: "Husk at sætte dine Fixtures – kun 15 minutter tilbage!"
    },
    {
      title: "Hej! Daniel her! 🫅🏻",
      body: "Du har glemt dine bud! Kun 15 minutter til kampstart – sæt dem nu!"
    },
    {
      title: "Sidste chance! 👀",
      body: "Om et kvarter starter en ny kamp! Dine bud mangler – sæt dem med det samme!"
    },
    {
      title: "15 minutter tilbage! 🚨",
      body: "Dine Fixtures mangler! Sæt dem hurtigt før fløjten går!"
    }
  ];
  
  const remainder = quotient % messages.length;
  return messages[remainder];
}

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    const currentTime = new Date();
    const quotient = currentTime.getHours() + currentTime.getDate();

    const { data: rows } = await supabaseAdmin
      .rpc("get_user_ids_for_before_match_start")
      .throwOnError();

    if (rows.length === 0) {
      return res.success("No matches found. Will not send notification.");
    }

    const recipients = getRecipients(rows);
  
    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      data: {
        url: `/fixtures`,
      },
      channelId: "default",
      ...constructMessage(quotient),
    }));

    return await sendNotifications("fixtures_before_match_start", messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error sending notifications:", error);
    return res.error(new Error(message));
  }
});
