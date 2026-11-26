export type PlayerCandidate = {
  round_id: string;
  match_id: string;
  sportmonks_player_id: number;
  name: string;
  club: string;
  position: string | null;
  jersey_number: number | null;
  image_url: string | null;
};

// Sportmonks lineup type_id: 11 = starting XI, 12 = bench. Keep starters so the
// candidate list stays votable (~22, not ~42). Falls back to the full lineup if
// the API didn't tag types on this fixture.
const STARTER_TYPE_ID = 11;

// Sportmonks position_id -> Danish label (24=GK, 25=Def, 26=Mid, 27=Att).
const POSITION_DA: Record<number, string> = {
  24: "Målmand",
  25: "Forsvar",
  26: "Midtbane",
  27: "Angriber",
};

// deno-lint-ignore no-explicit-any
const positionLabel = (lineup: any): string | null => {
  if (typeof lineup?.position_id === "number" && POSITION_DA[lineup.position_id]) {
    return POSITION_DA[lineup.position_id];
  }
  const name = lineup?.position?.name;
  return typeof name === "string" ? name : null;
};

/**
 * Map a Sportmonks fixture (with `participants` + `lineups.player`) to the
 * round's Player-of-the-Week candidates. The player's club code comes from the
 * fixture participants (team_id -> short_code), the same short_code the match's
 * home/away were built from, so it matches `fixtures_matches` / `public.clubs`.
 */
// deno-lint-ignore no-explicit-any
export const mapLineupToCandidates = ({ fixture, roundId, matchId }: { fixture: any; roundId: string; matchId: string }): PlayerCandidate[] => {
  // deno-lint-ignore no-explicit-any
  const lineups: any[] = Array.isArray(fixture?.lineups) ? fixture.lineups : [];
  if (lineups.length === 0) return [];

  // team_id -> club short_code
  // deno-lint-ignore no-explicit-any
  const participants: any[] = Array.isArray(fixture?.participants) ? fixture.participants : [];
  const teamToClub = new Map<number, string>();
  for (const p of participants) {
    if (typeof p?.id === "number" && typeof p?.short_code === "string") {
      teamToClub.set(p.id, p.short_code);
    }
  }

  const starters = lineups.filter((l) => l?.type_id === STARTER_TYPE_ID);
  const source = starters.length > 0 ? starters : lineups;

  const seen = new Set<number>();
  const candidates: PlayerCandidate[] = [];

  for (const l of source) {
    const player = l?.player ?? {};
    const spId = typeof player?.id === "number" ? player.id : typeof l?.player_id === "number" ? l.player_id : null;
    if (spId == null || seen.has(spId)) continue;

    const name = player?.display_name ?? player?.name ?? l?.player_name ?? null;
    if (!name) continue;

    const club = (typeof l?.team_id === "number" ? teamToClub.get(l.team_id) : null) ?? null;
    if (!club) continue; // need a club code to render the player

    seen.add(spId);
    candidates.push({
      round_id: roundId,
      match_id: matchId,
      sportmonks_player_id: spId,
      name,
      club,
      position: positionLabel(l),
      jersey_number: typeof l?.jersey_number === "number" ? l.jersey_number : null,
      image_url: typeof player?.image_path === "string" ? player.image_path : null,
    });
  }

  return candidates;
};
