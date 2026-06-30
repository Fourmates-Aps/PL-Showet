import { getTournamentsWithSeasons } from '@/lib/fixtures';
import FixturesTournamentsTable from '@/features/fixtures/components/fixtures-tournaments-table';
import type { FixturesTournamentRow } from './fixtures-tournaments-columns';

export default async function FixturesTournamentListing() {
  const tournaments = await getTournamentsWithSeasons();

  if (!tournaments || tournaments.length === 0) {
    return (
      <div className="text-sm text-muted-foreground">
        No tournaments found.
      </div>
    );
  }

  // Flatten tournaments into simple rows for a single table
  const rows: FixturesTournamentRow[] = tournaments.flatMap((t) =>
    (t.fixtures_seasons || []).map((s) => ({
      tournament_name: t.name,
      season_id: s.id,
      name: s.name,
      tournament_id: s.tournament_id,
      sportmonks_id: (s as any).sportmonks_id as number
    }))
  );

  return <FixturesTournamentsTable data={rows} />;
}

