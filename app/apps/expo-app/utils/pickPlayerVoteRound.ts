export type VoteRoundRow = {
  id: string;
  player_vote_open: boolean;
  player_vote_closes_at: string | null;
  /** Number of candidates synced for the round. */
  candidates: number;
};

export type ActiveVoteRound = { roundId: string; open: boolean; closesAt: string | null };

export const isVoteOpen = (round: Pick<VoteRoundRow, "player_vote_open" | "player_vote_closes_at">, now: number) =>
  round.player_vote_open && (!round.player_vote_closes_at || Date.parse(round.player_vote_closes_at) > now);

/**
 * Which Player-of-the-Week round the app shows: the open vote if there is one,
 * otherwise the most recent vote (to show its result). Rounds without candidates
 * never count.
 *
 * Ordered by the vote window, not the round number — numbers restart every
 * season, vote windows don't.
 *
 * Replaces a scan of every fixtures_round_players row, which PostgREST capped at
 * 1000: with ~590 candidates a round, the open round fell past the cap from the
 * third voted round on, and the app showed the previous round as "closed".
 */
export const pickPlayerVoteRound = (rounds: VoteRoundRow[], now: number = Date.now()): ActiveVoteRound | null => {
  const voted = rounds.filter((r) => r.candidates > 0);

  const open = voted.find((r) => isVoteOpen(r, now));
  const latest = voted
    .filter((r) => r.player_vote_closes_at)
    .sort((a, b) => Date.parse(b.player_vote_closes_at!) - Date.parse(a.player_vote_closes_at!))[0];

  const round = open ?? latest;
  if (!round) return null;

  return { roundId: round.id, open: isVoteOpen(round, now), closesAt: round.player_vote_closes_at };
};
