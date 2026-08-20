import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ClubsEditor } from '@/features/clubs/components/clubs-editor';

export const metadata = {
  title: 'Dashboard: Teams'
};

export default function ClubsPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Teams'
          description='Brand colours, names and leagues for every club in the app — including the favourite-team picker'
        />
        <Separator />
        <Suspense fallback={<Skeleton className='h-[500px] w-full rounded-lg' />}>
          <ClubsEditor />
        </Suspense>
      </div>
    </PageContainer>
  );
}
