import { PlayerCandidate } from "./mapLineupToCandidates.ts";

// Sportmonks position_id -> Danish label (24=GK, 25=Def, 26=Mid, 27=Att).
const POSITION_DA: Record<number, string> = {
  24: "Målmand",
  25: "Forsvar",
  26: "Midtbane",
  27: "Angriber",
};

/**
 * Map a Sportmonks team squad (`/squads/teams/{id}?include=player`) to
 * Player-of-the-Week candidates — the WHOLE roster, including players who never
 * featured in the round's match. The club code is the fixture participant's
 * short_code (same one `fixtures_matches` / `public.clubs` use); match_id ties
 * the team to its match in the round.
 */
export const mapSquadToCandidates = ({
  squad,
  roundId,
  matchId,
  club,
}: {
  // deno-lint-ignore no-explicit-any
  squad: any[];
  roundId: string;
  matchId: string;
  club: string;
}): PlayerCandidate[] => {
  const seen = new Set<number>();
  const candidates: PlayerCandidate[] = [];

  for (const s of squad) {
    const player = s?.player ?? {};
    const spId = typeof player?.id === "number" ? player.id : typeof s?.player_id === "number" ? s.player_id : null;
    if (spId == null || seen.has(spId)) continue;

    const name = player?.display_name ?? player?.name ?? null;
    if (!name) continue;

    const posId = typeof player?.position_id === "number" ? player.position_id : typeof s?.position_id === "number" ? s.position_id : null;
    const jersey =
      typeof s?.jersey_number === "number" ? s.jersey_number : typeof player?.jersey_number === "number" ? player.jersey_number : null;

    seen.add(spId);
    candidates.push({
      round_id: roundId,
      match_id: matchId,
      sportmonks_player_id: spId,
      name,
      club,
      position: posId != null ? (POSITION_DA[posId] ?? null) : null,
      jersey_number: jersey,
      image_url: typeof player?.image_path === "string" ? player.image_path : null,
    });
  }

  return candidates;
};
