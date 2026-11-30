import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { getRoundsBySeasonId } from '@/lib/rounds';
import FixturesRoundsTable from '@/features/fixtures/components/fixtures-rounds-table';
import type { RoundRow } from '@/features/fixtures/components/rounds-columns';
import { getSeasonById } from '@/lib/fixtures';

export const metadata = { title: 'Dashboard: Fixtures - Season' };

export default async function Page({ params }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sort?: string; desc?: string }>;
}) {
  const { id } = await params;
  // Server-fetch rounds and season; client table provides sorting UI
  const [season, rounds] = await Promise.all([
    getSeasonById(id),
    getRoundsBySeasonId(id, { column: 'number', desc: true })
  ]);

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title={season?.name ?? `Season ${id}`} description='' />
        </div>
        <Separator />
        <FixturesRoundsTable data={rounds as RoundRow[]} />
      </div>
    </PageContainer>
  );
}
