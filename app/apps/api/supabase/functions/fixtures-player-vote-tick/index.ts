// Player-of-the-Week automation tick (cron, ~every 30 min):
//   • AUTO-CLOSE  rounds whose 24h window has lapsed → close + "closed" push.
//   • AUTO-OPEN   the latest round once every match has concluded and it has
//                 never been opened → sync the full squads, open for 24h, "open" push.
// Idempotent: a round opens once (closes_at stays set) and closes once (only
// player_vote_open=true rows are processed). Cron-guarded.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { cronGuard } from "../_shared/guard.ts";
import { res } from "../_utils/res.ts";
import { shouldUpdateMatchStates } from "../_utils/matchStates.ts";
import { syncRoundPlayers } from "../_utils/syncRoundPlayers.ts";

const SUPABASE_URL = "https://cbcjdibvxujfpdkqnpsz.supabase.co";

const notify = async (phase: "open" | "close") => {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const cronSecret = Deno.env.get("CRON_SECRET") ?? "";
  try {
    await fetch(`${SUPABASE_URL}/functions/v1/notify-fixtures-player-vote`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        "x-cron-secret": cronSecret,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phase }),
    });
  } catch (e) {
    console.error(`player-vote ${phase} notification failed`, e);
  }
};

Deno.serve(async (req) => {
  try {
    cronGuard(req);

    const now = new Date().toISOString();

    // ── AUTO-CLOSE ────────────────────────────────────────────────────────
    const { data: toClose } = await supabaseAdmin
      .from("fixtures_rounds")
      .select("id")
      .eq("player_vote_open", true)
      .not("player_vote_closes_at", "is", null)
      .lt("player_vote_closes_at", now)
      .throwOnError();

    for (const r of toClose ?? []) {
      await supabaseAdmin.from("fixtures_rounds").update({ player_vote_open: false } as never).eq("id", r.id).throwOnError();
    }
    if ((toClose?.length ?? 0) > 0) {
      await notify("close");
    }

    // ── AUTO-OPEN ─────────────────────────────────────────────────────────
    // Scope to the ACTIVE season only. Ordering rounds by number across ALL
    // seasons let an old season's higher round numbers (e.g. round 19 of a past
    // season) win over the current season's latest round.
    const seasonRes = await supabaseAdmin
      .from("fixtures_seasons")
      .select("id")
      .eq("active", true)
      .order("starts_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .throwOnError();
    const activeSeasonId = (seasonRes.data as { id: string } | null)?.id ?? null;

    // Candidate rounds of the active season that have never been opened
    // (closes_at null), highest number first. We iterate and open the FIRST one
    // that is fully finished — NOT just the highest round. Otherwise a future
    // round that already exists but hasn't been played (e.g. round 13 scheduled
    // while round 12 is the one that just finished) would be the "highest" and,
    // being unfinished, block round 12 from ever opening.
    let candidates: { id: string }[] = [];
    if (activeSeasonId) {
      const roundsRes = await supabaseAdmin
        .from("fixtures_rounds")
        .select("id")
        .eq("season_id", activeSeasonId)
        .is("player_vote_closes_at", null as never)
        .order("number", { ascending: false })
        .limit(15)
        .throwOnError();
      candidates = (roundsRes.data as { id: string }[] | null) ?? [];
    }

    let opened = 0;
    for (const round of candidates) {
      const { count: total } = await supabaseAdmin
        .from("fixtures_matches")
        .select("id", { count: "exact", head: true })
        .eq("round_id", round.id);

      const { count: unfinished } = await supabaseAdmin
        .from("fixtures_matches")
        .select("id", { count: "exact", head: true })
        .eq("round_id", round.id)
        .in("state", shouldUpdateMatchStates);

      // Not fully finished → skip to the next (lower) round.
      if (!((total ?? 0) > 0 && (unfinished ?? 0) === 0)) continue;

      const count = await syncRoundPlayers(round.id);
      if (count > 0) {
        const closesAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
        await supabaseAdmin
          .from("fixtures_rounds")
          .update({ player_vote_open: true, player_vote_closes_at: closesAt } as never)
          .eq("id", round.id)
          .throwOnError();
        await notify("open");
        opened = count;
      }
      // Open at most one round per tick.
      break;
    }

    return res.success(`Player vote tick: closed ${toClose?.length ?? 0} round(s), opened ${opened > 0 ? 1 : 0} round (${opened} candidates)`);
  } catch (e) {
    return res.error(e);
  }
});
