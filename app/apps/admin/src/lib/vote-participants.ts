import { supabaseAdmin } from '@/lib/supabaseAdmin';

export type VoteParticipant = {
  name: string;
  email: string;
  votedFor: string | null;
  votedAt: string;
};

type Row = {
  name: string | null;
  email: string | null;
  voted_for: string | null;
  voted_at: string;
};

/** Admin-only (service role): who voted in a Player-of-the-Week round. */
export async function getRoundVoteParticipants(
  roundId: string
): Promise<VoteParticipant[]> {
  // Degrade gracefully: a missing/erroring RPC (e.g. before the migration is
  // applied) must not 500 the whole round page — just hide this card.
  const { data, error } = await supabaseAdmin.rpc(
    'get_round_vote_participants' as never,
    { p_round_id: roundId } as never
  );
  if (error) {
    console.error('[getRoundVoteParticipants] RPC failed:', error.message);
    return [];
  }
  const rows = ((data as unknown) as Row[]) ?? [];
  return rows.map((r) => ({
    name: r.name ?? r.email ?? '—',
    email: r.email ?? '',
    votedFor: r.voted_for,
    votedAt: r.voted_at
  }));
}
