// Player-of-the-Week automation tick (cron, ~every 30 min):
//   • AUTO-CLOSE  rounds whose window has lapsed → close + "closed" push.
//   • AUTO-OPEN   every Monday 00:00 Copenhagen: the weekend's round (latest
//                 round that has kicked off, never opened) → sync the full
//                 squads, open until Tuesday 00:00 Copenhagen, "open" push.
// Idempotent: a round opens once (closes_at stays set) and closes once (only
// player_vote_open=true rows are processed). Cron-guarded.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { cronGuard } from "../_shared/guard.ts";
import { res } from "../_utils/res.ts";
import { isVoteDay, nextCopenhagenMidnight, pickRoundToOpen } from "../_utils/voteSchedule.ts";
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

    // Fixed weekly window: open all of Monday, Copenhagen time (00:00 → Tue
    // 00:00), for the weekend's round. Any tick on Monday can open it, so a
    // missed 00:00 tick self-heals at 00:30. Rounds with a Monday-night match
    // open too — full squads are candidates, so those players are votable.
    let opened = 0;
    const nowDate = new Date();
    if (activeSeasonId && isVoteDay(nowDate)) {
      const roundsRes = await supabaseAdmin
        .from("fixtures_rounds")
        .select("id, number, player_vote_closes_at, fixtures_matches!fixtures_matches_round_id_fkey(starts_at)")
        .eq("season_id", activeSeasonId)
        .order("number", { ascending: false })
        .limit(5)
        .throwOnError();
      const round = pickRoundToOpen((roundsRes.data ?? []) as never, nowDate);

      if (round) {
        const count = await syncRoundPlayers(round.id);
        if (count > 0) {
          await supabaseAdmin
            .from("fixtures_rounds")
            .update({ player_vote_open: true, player_vote_closes_at: nextCopenhagenMidnight(nowDate).toISOString() } as never)
            .eq("id", round.id)
            .throwOnError();
          await notify("open");
          opened = count;
        }
      }
    }

    return res.success(`Player vote tick: closed ${toClose?.length ?? 0} round(s), opened ${opened > 0 ? 1 : 0} round (${opened} candidates)`);
  } catch (e) {
    return res.error(e);
  }
});
