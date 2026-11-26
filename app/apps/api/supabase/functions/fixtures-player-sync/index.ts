// Player-of-the-Week sync: populate the current round's vote candidates from the
// Match of the Week's Sportmonks lineup. Idempotent (upsert, never delete — so
// re-running after votes are cast preserves them). Triggered by the admin
// "Sync lineup" action (or a cron); guarded by the cron secret like `update`.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";
import { cronGuard } from "../_shared/guard.ts";
import { fetchFixtureLineups } from "../_utils/fetchFixtureLineups.ts";
import { mapLineupToCandidates } from "../_utils/mapLineupToCandidates.ts";

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    // Optional { round_id } body targets a specific round; default = latest.
    let roundId: string | null = null;
    try {
      const body = await req.json();
      roundId = typeof body?.round_id === "string" ? body.round_id : null;
    } catch {
      /* no body */
    }

    if (!roundId) {
      const { data: round } = await supabaseAdmin
        .from("fixtures_rounds")
        .select("id")
        .order("number", { ascending: false })
        .limit(1)
        .maybeSingle()
        .throwOnError();
      roundId = round?.id ?? null;
    }

    if (!roundId) {
      return res.success("No round found");
    }

    // The round's Match of the Week.
    const { data: motwMatch } = await supabaseAdmin
      .from("fixtures_matches")
      .select("id, round_id, sportmonks_id, home, away")
      .eq("round_id", roundId)
      .eq("motw", true)
      .limit(1)
      .maybeSingle()
      .throwOnError();

    if (!motwMatch) {
      return res.success("No Match of the Week set for the round");
    }

    const payload = await fetchFixtureLineups(motwMatch.sportmonks_id);
    const candidates = mapLineupToCandidates({
      fixture: payload?.data,
      roundId: motwMatch.round_id,
      matchId: motwMatch.id,
    });

    if (candidates.length === 0) {
      return res.success("No lineup players returned yet (lineups are usually set ~1h before kickoff)");
    }

    // fixtures_round_players isn't in the generated Database type yet (new table).
    const db = supabaseAdmin as unknown as { from: (t: string) => { upsert: (rows: unknown, opts: unknown) => { throwOnError: () => Promise<unknown> } } };
    await db
      .from("fixtures_round_players")
      .upsert(candidates, { onConflict: "round_id,sportmonks_player_id" })
      .throwOnError();

    return res.success(`Synced ${candidates.length} player candidates for the round's Match of the Week`);
  } catch (e) {
    return res.error(e);
  }
});
