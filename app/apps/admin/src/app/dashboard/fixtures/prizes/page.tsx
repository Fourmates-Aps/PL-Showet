import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { PrizesEditor } from '@/features/fixtures/components/prizes-editor';

export const metadata = {
  title: 'Dashboard: Fixtures prizes'
};

export default function FixturesPrizesPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Fixtures prizes'
          description='Edit the prize shown to players for each round of the active season'
        />
        <Separator />
        <PrizesEditor />
      </div>
    </PageContainer>
  );
}
