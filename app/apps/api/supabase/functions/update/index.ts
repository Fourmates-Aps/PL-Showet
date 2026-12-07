// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { fetchMatchesByRows } from "../_utils/fetchMatchesByRows.ts";
import { getFixtures } from "../_utils/getFixtures.ts";
import { res } from "../_utils/res.ts";
import { shouldUpdateMatchStates } from "../_utils/matchStates.ts";
import { cronGuard } from "../_shared/guard.ts";
import { sendFixturesCorrectResultNotifications } from "../_utils/sendFixturesCorrectResultNotifications.ts";

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    const rows = await supabaseAdmin
      .from("fixtures_matches")
      .select("*")
      .in("state", shouldUpdateMatchStates)
      // .lt("starts_at", new Date().toISOString())
      // .gt("home_score", 8)
      .limit(50) /* Sportmonks multi endpoint has a limit of 50 fixtures */
      .throwOnError();

    // `count` is only populated when the query asks for it, so it was always null
    // here — with no live matches the function went on to call Sportmonks with an
    // empty id list and 500'd every minute ("Error: Fetching matches").
    if (!rows.data?.length) {
      return res.success("No fixtures to update");
    }

    const matches = await fetchMatchesByRows(rows);
    const fixtures = getFixtures({ rows, matches });

    await supabaseAdmin
      .from("fixtures_matches")
      .upsert(fixtures)
      .throwOnError();

    await sendFixturesCorrectResultNotifications(fixtures);

    // The upsert above fires the scoring trigger (points + round stats). If that
    // just completed the round, open the Player-of-the-Week vote right away —
    // this is what makes "round evaluated -> voting opens + push" near-instant
    // instead of waiting for the 30-min safety cron. Fire-and-forget.
    try {
      await fetch("https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/fixtures-player-vote-tick", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""}`,
          "x-cron-secret": Deno.env.get("CRON_SECRET") ?? "",
          "Content-Type": "application/json",
        },
        body: "{}",
      });
    } catch (e) {
      console.error("player-vote tick trigger failed", e);
    }

    return res.success("Fixtures updated");
  } catch (e) {
    return res.error(e);
  }
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54521/functions/v1/update' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
