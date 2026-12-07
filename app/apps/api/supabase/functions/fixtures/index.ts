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

    // Self-heal: a round that was created but never published is invisible in
    // the app, so nobody can guess and no Player-of-the-Week vote follows.
    // (There is no "unpublish" in the admin, so a hidden latest round is always
    // a miss, never intent.)
    if (latestRound && !latestRound.published && (latestRound.matches?.length ?? 0) > 0) {
      await publishRound(latestRound.id);
    }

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

    // Publish straight away so the round is visible and guessable without an
    // admin. The UPDATE fires trigger_fixtures_new_round_notification → the
    // usual "new round" push, still gated by the admin's fixtures toggle.
    await publishRound(roundWithStartingDate.id);

    await sendFixturesRoundSummaryNotifications(latestRound);

    return res.success("Fixtures created and published");
  } catch (e) {
    return res.error(e);
  }
});

const publishRound = async (roundId: string) => {
  await supabaseAdmin
    .from("fixtures_rounds")
    .update({ published: true })
    .eq("id", roundId)
    .throwOnError();
};

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54521/functions/v1/fixtures' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0' \
    --header 'Content-Type: application/json' \
    --data '{"name":"Functions"}'

*/
