import { supabase } from '@/utils/supabase';
import type { Tables } from 'auth/supabase/database.types';

export type Match = Tables<'fixtures_matches'>;

export async function getMatchesByRoundId(
  roundId: string
): Promise<
  Array<
    Pick<
      Match,
      'id' | 'home' | 'away' | 'home_score' | 'away_score' | 'motw' | 'state' | 'starts_at'
    >
  >
> {
  const { data, error } = await supabase
    .from('fixtures_matches')
    .select('id, home, away, home_score, away_score, motw, state, starts_at')
    .eq('round_id', roundId)
    .order('starts_at', { ascending: true });

  if (error) {
    console.error('Failed to fetch matches by round id:', error);
    throw new Error(error.message);
  }

  return (data ??
    []) as Array<
    Pick<
      Match,
      'id' | 'home' | 'away' | 'home_score' | 'away_score' | 'motw' | 'state' | 'starts_at'
    >
  >;
}

export async function getSubmissionScoreCountsByMatchId(matchId: string): Promise<
  Array<{ label: string; count: number }>
> {
  const { data, error } = await supabase
    .from('fixtures_submissions')
    .select('home_score, away_score')
    .eq('match_id', matchId);

  if (error) {
    console.error('Failed to fetch submissions by match id:', error);
    throw new Error(error.message);
  }

  const counts = new Map<string, number>();
  for (const row of data || []) {
    const key = `${row.home_score}-${row.away_score}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
}


