import { supabase } from '@/utils/supabase';
import type { Tables } from 'auth/supabase/database.types';

export type Tournament = Tables<'fixtures_tournaments'>;
export type Season = Tables<'fixtures_seasons'>;

export async function getTournamentsWithSeasons(): Promise<
  Array<Tournament & { fixtures_seasons: Season[] }>
> {
  const { data, error } = await supabase
    .from('fixtures_tournaments')
    .select(
      'id, name, active, fixtures_seasons(id, tournament_id, name, sportmonks_id)'
    )
    .order('name', { ascending: true });

  if (error) {
    console.error('Failed to fetch tournaments with seasons:', error);
    throw new Error(error.message);
  }

  // Ensure a consistent array shape
  return (data as Array<Tournament & { fixtures_seasons: Season[] }>) ?? [];
}

export async function getSeasonById(
  seasonId: string
): Promise<Pick<Season, 'id' | 'name'> | null> {
  const { data, error } = await supabase
    .from('fixtures_seasons')
    .select('id, name')
    .eq('id', seasonId)
    .single();

  if (error) {
    console.error('Failed to fetch season by id:', error);
    throw new Error(error.message);
  }

  return (data as Pick<Season, 'id' | 'name'>) ?? null;
}
