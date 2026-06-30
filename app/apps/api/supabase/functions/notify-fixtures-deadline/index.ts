import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { cronGuard } from "../_shared/guard.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { ExpoPushMessage } from "../_types/notifications.ts";
import { getRecipients } from "../_utils/getRecipients.ts";
import { incrementDateByMinutes } from "../_utils/incrementDateBySeconds.ts";
import { res } from "../_utils/res.ts";
import { sendNotifications } from "../_utils/sendNotifications.ts";
import { Database } from "../_types/database.types.ts";

type UserData = {
  isMember: boolean;
  hasSubmission: boolean;
}

const constructMessage = (dateOfTheMonth: number, { isMember, hasSubmission }: UserData) => {
  if (!isMember && !hasSubmission) {
    const messages: Omit<ExpoPushMessage, "to">[] = [
      {
        title: "For sent 🤚",
        body: "Som medlem kan du sætte sine Fixtures helt frem til kampstart.",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Du missede deadline for Fixtures ☠️",
        body: "Nu ender du som nummer sjok i din Venneliga. Medmindre du melder dig ind nu!",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Du står til 0 point 😱",
        body: "Bliv medlem og sæt dine bud helt op til kampstart til HVER kamp.",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Du kan stadig nå det! 🏃",
        body: "Deadline for Fixtures-runden er overskredet, men som medlem kan du stadig nå det",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Øv! Du glemte det 😢",
        body: "Dine Fixtures blev ikke sat, men du kan redde runden som medlem!",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Red runden nu 🚨",
        body: "Du glemte Fixtures, men du kan stadig redde runden som medlem!",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Du sakker bagud... for nu 😬",
        body: "Tag sagen i egen hånd og bliv medlem så du kan sætte dine Fixtures!",
        data: {
          url: `/member`,
        },
      },
      {
        title: "0 point? Ikke nødvendigvis 👀",
        body: "Som medlem kan du stadig nå at. Meld dig ind, inden det er for sent!",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Glemte du det nu igen? 🤦",
        body: "Meld dig ind nu og sæt dine Fixtures så du ikke sakker bagud!",
        data: {
          url: `/member`,
        },
      },
    ];

    const remainder = dateOfTheMonth % messages.length;
    return messages[remainder];
  }

  if (!isMember && hasSubmission) {
    const messages: Omit<ExpoPushMessage, "to">[] = [
      {
        title: "Er du nu helt sikker? 🤔",
        body: "Runden starter om lidt – bliv medlem og ret dine Fixtures helt frem til kampstart.",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Dine bud er ikke låst endnu 🔓",
        body: "Meld dig ind nu og justér dine Fixtures helt op til kampstart.",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Er det nok til førstepladsen? 🥇",
        body: "Hvis ikke kan du stadig rette dine Fixtures som medlem.",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Set startopstillingen? 👀",
        body: "Du kan stadig rette dine Fixtures frem til kampstart som medlem.",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Runden er i gang ⚽",
        body: "Første kamp starter om lidt og der er massere på spil.",
      },
      {
        title: "Så er det nu ⏱️",
        body: "Fixtures-runden er i gang. Hvem klarer det mon bedst?"
      },
      {
        title: "Det er nu det gælder ⚡️",
        body: "Runden er startet, og husk: Hver runde tæller!"
      },
      {
        title: "Er du klar til runden? 👀",
        body: "Bliv medlem og finpuds dine Fixtures helt frem til kampstart.",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Sidste justeringer? 🧠",
        body: "Som medlem kan du stadig rette dine Fixtures før kampstart.",
        data: {
          url: `/member`,
        },
      },
      {
        title: "Tilfreds med dine bud? 🤔",
        body: "Hvis ikke, kan du stadig nå at rette dem som medlem.",
        data: {
          url: `/member`,
        },
      },
    ];

    const remainder = dateOfTheMonth % messages.length;
    return messages[remainder];
  }

  if (isMember && !hasSubmission) {
    const messages: Omit<ExpoPushMessage, "to">[] = [
      {
        title: "Dine Fixtures mangler ⚠️",
        body: "Sæt dem nu - hver runde tæller!"
      },
      {
        title: "Du har glemt det, har du ikke? 😅",
        body: "Det sker for selv den bedste, men få nu sat de Fixtures, makker!",
      },
      {
        title: "1 time tilbage! 🕒",
        body: "Skynd dig ind og sæt dine Fixtures!"
      },
      {
        title: "Runden starter snart! 🚨",
        body: "Få dine Fixtures på plads, inden det er for sent!"
      },
      {
        title: "Du står til 0 point! 😱",
        body: "Skynd dig ind og sæt dine Fixtures!"
      },
      {
        title: "Dine bud mangler! 📝",
        body: "Som medlem kan du stadig nå det. Skynd dig!"
      },
      {
        title: "Er du klar? 🤔",
        body: "Du har stadig mulighed for at sætte dine Fixtures."
      },
      {
        title: "Ingen Fixtures endnu? 😬",
        body: "Få dem på plads nu. Hver runde tæller!"
      },
      {
        title: "Du har glemt dine Fixtures! ⚠️",
        body: "Som medlem kan du stadig nå det. Skynd dig!"
      },
    ];

    const remainder = dateOfTheMonth % messages.length;
    return messages[remainder];
  }

  if (isMember && hasSubmission) {
    const messages: Omit<ExpoPushMessage, "to">[] = [
      {
        title: "I tvivl? 🤔",
        body: "Du kan altid rette dit bud helt op til kampstart.",
      },
      {
        title: "\"Hvad gættede jeg?\" 👴🏻",
        body: "Glemt hvad du har sat i Fixtures? Hop ind og få genopfrisket hukommelsen.",
      },
      {
        title: "Er du nu helt sikker? 🤔",
        body: "Husk at du kan rette dine bud helt frem til kampstart!",
      },
      {
        title: "Sidste chance for at rette! 💪",
        body: "Du kan stadig nå det som medlem, men så er det altså nu!",
      },
      {
        title: "Er det nok til førstepladsen? 🥇",
        body: "Hvis ikke, kan du stadig nå at ændre dine bud!",
      },
      {
        title: "Set startopstillingen? 👀",
        body: "Husk at du kan rette dine bud helt frem til kampstart!",
      },
      {
        title: "Hver runde tæller! 💪",
        body: "Der er massere på spil. Hvis du vil ændre dine bud skal det være snart!",
      },
      {
        title: "Så er det nu ⏱️",
        body: "Fixtures-runden starter om lidt. Hvem klarer det mon bedst?"
      },
      {
        title: "Det er nu det gælder ⚡️",
        body: "Runden starter snart, og husk: Hver runde tæller!"
      },
    ];

    const remainder = dateOfTheMonth % messages.length;
    return messages[remainder];
  }
}

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    if (req.method !== "POST") {
      return res.error(new Error("Method Not Allowed"), 405);
    }

    const dateOfTheMonth = new Date().getDate();

    const lowerBound = incrementDateByMinutes(new Date(), -15).toISOString();
    const upperBound = new Date().toISOString();

    const { data: round } = await supabaseAdmin
      .from("fixtures_rounds")
      .select("*")
      .gt("starts_at", lowerBound)
      .lt("starts_at", upperBound)
      .maybeSingle()
      .throwOnError();

    if (!round) {
      return res.success("No notifications to send.");
    }

    const { data: rows } = await supabaseAdmin
      .rpc("get_user_ids_for_deadline_by_round", { 
        _season_id: round.season_id,
        _round_number: round.number,
      })
      .throwOnError();

    const data = mapRows(rows);
    const recipients = getRecipients(rows);
  
    const messages = recipients.map((recipient): ExpoPushMessage => ({
      to: recipient.token,
      data: {
        url: `/fixtures`,
      },
      channelId: "default",
      ...constructMessage(dateOfTheMonth, data[recipient.user_id]),
    }));

    return await sendNotifications("fixtures_deadline", messages);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Error sending notifications:", error);
    return res.error(message);
  }
});

/**
 * Maps the data received from the rpc function
 * so the value can easily be accessed by user_id
 */
const mapRows = (rows: Database["public"]["Functions"]["get_user_ids_for_deadline_by_round"]["Returns"]) =>
  rows.reduce((acc, curr) => {
    acc[curr.user_id] = {
      isMember: curr.is_member,
      hasSubmission: curr.has_submission,
    };
    
    return acc;
  }, {} as Record<string, UserData>);