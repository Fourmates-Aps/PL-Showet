// Setup type definitions for built-in Supabase Runtime APIs
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { TablesInsert } from "../_types/database.types.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "./getRecipients.ts";
import { handleError } from "./handleError.ts";
import { matchFinishedStates } from "./didMatchFinish.ts";

const constructMessage = (match: TablesInsert<"fixtures_matches">) => {
  if (match.motw) {
    const messages = [
      {
        title: "Fuldtræffer i MOTW! 💥",
        body: "Hvem havde set den komme? Det havde du selvfølgelig.",
      },
      {
        title: "Pletskud 🎯",
        body: "Maksimalt udbytte på én kamp. Så bliver det ikke meget bedre!",
      },
      {
        title: "\"Unbelievable Jeff!\" 🥸",
        body: "18 point lige ned i lommen!",
      },
    ];
  
    const remainder = match.sportmonks_id % messages.length;
    return messages[remainder];
  }

  const messages = [
    {
      title: "Boom! Ny træffer! 💥",
      body: "Det var en rigtig Fixtures-slasker du lige satte op i krogen. Well done!",
    },
    {
      title: "Den ramte du sgu lige i r*ven! ⚽️",
      body: `Ny fuldtræffer i ${match.home}-${match.away}! Vi bøjer os i støvet.`,
    },
    {
      title: "Bravo! 👏",
      body: `Stående applaus herfra. Du ramte plet i ${match.home}-${match.away}!`,
    },
    {
      title: "Woop woop! 🕺",
      body: `Godt ramt! Du har sgu en fuldtræffer i ${match.home}-${match.away}!. Der må gerne danses.`,
    },
    {
      title: "\"Unbelievable Jeff!\" 🥸",
      body: "9 point lige ned i lommen!",
    },
    {
      title: "En sejr er en sejr! 🏆",
      body: `Og sådan én har du lige fået i Fixtures, hvor du ramte plet i ${match.home}-${match.away}!`,
    },
  ];

  const remainder = match.sportmonks_id % messages.length;
  return messages[remainder];
}

export const getFixturesCorrectResultNotificationMessages = async (match: TablesInsert<"fixtures_matches">) => {
  try {
    if (!match.id || typeof match.away_score !== "number" || typeof match.home_score !== "number") {
      handleError("Invalid match", match);
    }

    if (!match.state || !matchFinishedStates.includes(match.state)) {
      return [];
    }

    const { data: rows } = await supabaseAdmin
      .rpc("get_user_ids_for_correct_result_by_match", { 
        _match_id: match.id,
        _away_score: match.away_score,
        _home_score: match.home_score,
      })
      .throwOnError();

    const recipients = getRecipients(rows);
  
    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      channelId: "default",
      data: {
        url: `/fixtures`,
      },
      ...constructMessage(match),
    }));

    return messages;
  } catch {
    return [];
  }
};
