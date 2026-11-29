// Manual Player-of-the-Week candidate sync: populate a round's vote candidates
// from every match's full squad. Admin-triggered (or a cron); cron-guarded.
// Idempotent (upsert, never delete). Body { round_id } targets a round; default
// = latest round.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { res } from "../_utils/res.ts";
import { cronGuard } from "../_shared/guard.ts";
import { syncRoundPlayers } from "../_utils/syncRoundPlayers.ts";

Deno.serve(async (req) => {
  try {
    cronGuard(req);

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

    const count = await syncRoundPlayers(roundId);
    if (count === 0) {
      return res.success("No lineup players returned yet (lineups are usually set ~1h before kickoff)");
    }

    return res.success(`Synced ${count} player candidates for the round`);
  } catch (e) {
    return res.error(e);
  }
});
