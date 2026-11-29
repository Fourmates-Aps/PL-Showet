import { supabaseAdmin } from "../_shared/supabaseAdmin.ts";
import { fetchFixturesLineupsMulti, fetchTeamSquad } from "./fetchFixtureLineups.ts";
import { PlayerCandidate } from "./mapLineupToCandidates.ts";
import { mapSquadToCandidates } from "./mapSquadToCandidates.ts";

/**
 * Populate a round's Player-of-the-Week candidates from the FULL current-season
 * squad of every team playing in the round — every registered player, whether
 * or not they featured in the match. Flow: the round's fixtures give the two
 * teams per match (participants); each team's `/squads/teams/{id}` gives its
 * whole roster. Idempotent: upsert, never delete, so re-running after votes are
 * cast preserves them. Returns the candidate count.
 */
export const syncRoundPlayers = async (roundId: string): Promise<number> => {
  const { data: matches } = await supabaseAdmin
    .from("fixtures_matches")
    .select("id, sportmonks_id")
    .eq("round_id", roundId)
    .throwOnError();

  if (!matches || matches.length === 0) return 0;

  // The round's season → its Sportmonks id, so we pull the exact-season squad
  // (2026/27) rather than whatever Sportmonks treats as "current".
  let seasonSportmonksId: number | undefined;
  const { data: round } = await supabaseAdmin
    .from("fixtures_rounds")
    .select("season_id")
    .eq("id", roundId)
    .maybeSingle()
    .throwOnError();
  if (round?.season_id) {
    const { data: season } = await supabaseAdmin
      .from("fixtures_seasons")
      .select("sportmonks_id")
      .eq("id", round.season_id)
      .maybeSingle()
      .throwOnError();
    if (typeof season?.sportmonks_id === "number") seasonSportmonksId = season.sportmonks_id;
  }

  const ids = matches.map((m) => m.sportmonks_id).filter((v): v is number => typeof v === "number");
  if (ids.length === 0) return 0;

  const matchBySportmonksId = new Map<number, string>(matches.map((m) => [m.sportmonks_id, m.id]));

  // The multi call carries `participants` (team id + short_code) for every
  // fixture — that's all we need here; lineups are ignored on purpose.
  const payload = await fetchFixturesLineupsMulti(ids);
  // deno-lint-ignore no-explicit-any
  const fixtures: any[] = Array.isArray(payload?.data) ? payload.data : [];

  // Distinct team per round → its sportmonks id, club short_code and match_id.
  const teams: { teamId: number; club: string; matchId: string }[] = [];
  const seenTeam = new Set<number>();
  for (const fx of fixtures) {
    const matchId = typeof fx?.id === "number" ? matchBySportmonksId.get(fx.id) : undefined;
    if (!matchId) continue;
    // deno-lint-ignore no-explicit-any
    const participants: any[] = Array.isArray(fx?.participants) ? fx.participants : [];
    for (const p of participants) {
      if (typeof p?.id === "number" && typeof p?.short_code === "string" && !seenTeam.has(p.id)) {
        seenTeam.add(p.id);
        teams.push({ teamId: p.id, club: p.short_code, matchId });
      }
    }
  }

  if (teams.length === 0) return 0;

  // Full squad per team (sequential — kind to the Sportmonks rate limit).
  const candidates: PlayerCandidate[] = [];
  for (const t of teams) {
    const squadPayload = await fetchTeamSquad(t.teamId, seasonSportmonksId);
    // deno-lint-ignore no-explicit-any
    const squad: any[] = Array.isArray(squadPayload?.data) ? squadPayload.data : [];
    candidates.push(...mapSquadToCandidates({ squad, roundId, matchId: t.matchId, club: t.club }));
  }

  if (candidates.length === 0) return 0;

  // A player can appear twice in one batch (duplicate squad entry, or the same
  // player registered to two of the round's clubs). Postgres rejects an upsert
  // whose batch hits the same conflict key twice ("cannot affect row a second
  // time"), so collapse to one row per (round_id, sportmonks_player_id).
  const unique = Array.from(
    new Map(candidates.map((c) => [c.sportmonks_player_id, c])).values(),
  );

  // fixtures_round_players isn't in the generated Database type yet (new table).
  const db = supabaseAdmin as unknown as {
    from: (t: string) => { upsert: (rows: unknown, opts: unknown) => { throwOnError: () => Promise<unknown> } };
  };
  await db.from("fixtures_round_players").upsert(unique, { onConflict: "round_id,sportmonks_player_id" }).throwOnError();

  return unique.length;
};
