import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * Club names and colours, read from `public.clubs` — the same rows the app reads
 * and the same rows the Teams dashboard edits.
 *
 * This replaces a hardcoded copy that lived in `src/utils/club.ts`. That copy had
 * already drifted from the app's own map (Chelsea, Liverpool and Newcastle were all
 * a shade off), and once admins can recolour a club or add one, a second hardcoded
 * list would be wrong the moment they did.
 *
 * Server-only. Client components get the same data from `/api/clubs`.
 */

export interface ClubSummary {
  code: string;
  name: string;
  longName: string;
  color: string;
}

/** Shown when a profile refers to a club that no longer exists. */
export const FALLBACK_CLUB_COLOR = '#6b7280';

let cache: { at: number; clubs: ClubSummary[] } | null = null;
const TTL_MS = 60_000;

/**
 * Every club, ordered for display.
 *
 * Cached for a minute because several dashboard pages ask for this while rendering
 * and clubs change a few times a season at most — but not longer, so an admin who
 * recolours a club sees it in the charts without wondering whether it saved.
 */
export async function getClubs(): Promise<ClubSummary[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.clubs;

  const { data, error } = await supabaseAdmin
    .from('clubs')
    .select('code, name, long_name, background_from')
    .order('sort_order', { ascending: true });

  if (error) throw new Error(`Could not load clubs: ${error.message}`);

  const clubs: ClubSummary[] = (data ?? []).map(
    (row: { code: string; name: string; long_name: string; background_from: string }) => ({
      code: row.code,
      name: row.name,
      longName: row.long_name,
      color: row.background_from
    })
  );

  cache = { at: Date.now(), clubs };
  return clubs;
}

/** Clubs keyed by code, for looking one up while mapping over rows. */
export async function getClubMap(): Promise<Map<string, ClubSummary>> {
  return new Map((await getClubs()).map((club) => [club.code, club]));
}
