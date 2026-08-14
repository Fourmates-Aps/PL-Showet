import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { MainPrizesEditor } from '@/features/fixtures/components/main-prizes-editor';

export const metadata = {
  title: 'Dashboard: Fixtures main prizes'
};

export default function FixturesMainPrizesPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Fixtures main prizes'
          description='Edit the top-3 season prizes shown on the app’s Fixtures Præmier tab'
        />
        <Separator />
        <MainPrizesEditor />
      </div>
    </PageContainer>
  );
}
