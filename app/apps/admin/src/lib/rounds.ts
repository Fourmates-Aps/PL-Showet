import { supabase } from '@/utils/supabase';
import type { Tables } from 'auth/supabase/database.types';

export type Round = Tables<'fixtures_rounds'>;

type SortableColumn = 'number' | 'id' | 'starts_at' | 'published';

export async function getRoundsBySeasonId(
  seasonId: string,
  sort?: { column: SortableColumn; desc?: boolean }
): Promise<Array<Pick<Round, 'id' | 'number' | 'starts_at' | 'published'>>> {
  const column: SortableColumn = sort?.column ?? 'number';
  const desc = Boolean(sort?.desc);

  const { data, error } = await supabase
    .from('fixtures_rounds')
    .select('id, number, starts_at, published')
    .eq('season_id', seasonId)
    .order(column, { ascending: !desc });

  if (error) {
    console.error('Failed to fetch rounds by season id:', error);
    throw new Error(error.message);
  }

  return (data ??
    []) as Array<Pick<Round, 'id' | 'number' | 'starts_at' | 'published'>>;
}


