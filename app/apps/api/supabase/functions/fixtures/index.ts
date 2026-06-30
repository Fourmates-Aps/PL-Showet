// Follow this setup guide to integrate the Deno language server with your editor:
// https://deno.land/manual/getting_started/setup_your_environment
// This enables autocomplete, go to definition, etc.

// Setup type definitions for built-in Supabase Runtime APIs
// import "jsr:@supabase/functions";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { getActiveSeason } from "../_utils/getActiveSeason.ts";
import { getActiveTournament } from "../_utils/getActiveTournament.ts";
import { getFixtures } from "../_utils/getFixtures.ts";
import { getLatestRound } from "../_utils/getLatestRound.ts";
import { getNextRound } from "../_utils/getNextRound.ts";
import { res } from "../_utils/res.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { NextRoundProps } from "../_types/nextRoundProps.ts";
import { incrementDateByHours } from "../_utils/incrementDateBySeconds.ts";
import { cronGuard } from "../_shared/guard.ts";
import { sendFixturesRoundSummaryNotifications } from "../_utils/sendFixturesRoundSummaryNotifications.ts";

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    const tournament = await getActiveTournament();
    const season = await getActiveSeason(tournament);
    const latestRound = await getLatestRound(season);

    const nextRound = await getNextRound({ latestRound, tournament, season });

    if (!nextRound) {
      return res.success("No next round to create yet");
    }

    const fixtures = getFixtures(nextRound);

    const roundWithStartingDate: NextRoundProps = {
      ...nextRound.round,
      starts_at: incrementDateByHours(fixtures[0].starts_at, -1).toISOString(),
    };

    await supabaseAdmin
      .from("fixtures_rounds")
      .insert(roundWithStartingDate)
      .throwOnError();

    await supabaseAdmin
      .from("fixtures_matches")
      .upsert(fixtures)
      .throwOnError();

    await sendFixturesRoundSummaryNotifications(latestRound);

    return res.success("Fixtures created");
  } catch (e) {
    return res.error(e);
  }
});

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54521/functions/v1/fixtures' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
