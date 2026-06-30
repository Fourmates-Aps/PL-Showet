import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import FixturesTournamentListing from '@/features/fixtures/components/fixtures-tournament-listing';

export const metadata = {
  title: 'Dashboard: Fixtures'
};

export default function Page() {
  return (
    <PageContainer scrollable={false}>
      <div className="flex flex-1 flex-col space-y-4">
        <div className="flex items-start justify-between">
          <Heading title="Fixtures" description="Tournaments and seasons" />
        </div>
        <Separator />
        <FixturesTournamentListing />
      </div>
    </PageContainer>
  );
}

