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

    if (rows.count === 0) {
      return res.success("No fixtures to update");
    }

    const matches = await fetchMatchesByRows(rows);
    const fixtures = getFixtures({ rows, matches });

    // One match per statement: the AFTER-UPDATE trigger recomputes the whole
    // round's leaderboard PER match, so a batched upsert runs that heavy recompute
    // N times in a single statement and hits the statement timeout, rolling the
    // whole sync back. Upserting one at a time keeps each statement to a single
    // round recompute. ponytail: sequential loop; batch per-round if N grows huge.
    for (const fixture of fixtures) {
      await supabaseAdmin.from("fixtures_matches").upsert(fixture).throwOnError();
    }

    await sendFixturesCorrectResultNotifications(fixtures);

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
