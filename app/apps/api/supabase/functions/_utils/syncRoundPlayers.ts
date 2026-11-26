import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { fetchFixturesLineupsMulti } from "./fetchFixtureLineups.ts";
import { mapLineupToCandidates, PlayerCandidate } from "./mapLineupToCandidates.ts";

/**
 * Populate a round's Player-of-the-Week candidates from every match's full squad
 * (one Sportmonks `multi` call). Idempotent: upsert, never delete, so re-running
 * after votes are cast preserves them. Returns the candidate count.
 */
export const syncRoundPlayers = async (roundId: string): Promise<number> => {
  const { data: matches } = await supabaseAdmin
    .from("fixtures_matches")
    .select("id, sportmonks_id")
    .eq("round_id", roundId)
    .throwOnError();

  if (!matches || matches.length === 0) return 0;

  const ids = matches.map((m) => m.sportmonks_id).filter((v): v is number => typeof v === "number");
  if (ids.length === 0) return 0;

  const matchBySportmonksId = new Map<number, string>(matches.map((m) => [m.sportmonks_id, m.id]));

  const payload = await fetchFixturesLineupsMulti(ids);
  // deno-lint-ignore no-explicit-any
  const fixtures: any[] = Array.isArray(payload?.data) ? payload.data : [];

  const candidates: PlayerCandidate[] = [];
  for (const fx of fixtures) {
    const matchId = typeof fx?.id === "number" ? matchBySportmonksId.get(fx.id) : undefined;
    if (!matchId) continue;
    candidates.push(...mapLineupToCandidates({ fixture: fx, roundId, matchId }));
  }

  if (candidates.length === 0) return 0;

  // fixtures_round_players isn't in the generated Database type yet (new table).
  const db = supabaseAdmin as unknown as {
    from: (t: string) => { upsert: (rows: unknown, opts: unknown) => { throwOnError: () => Promise<unknown> } };
  };
  await db.from("fixtures_round_players").upsert(candidates, { onConflict: "round_id,sportmonks_player_id" }).throwOnError();

  return candidates.length;
};
