import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { TravelBackgroundsEditor } from '@/features/rejser/components/travel-backgrounds-editor';

export const metadata = {
  title: 'Dashboard: Rejser team backgrounds'
};

export default function RejserBackgroundsPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Rejser backgrounds'
          description='Background image behind each team’s trip cards on the Rejser page (public + members)'
        />
        <Separator />
        <Suspense fallback={<Skeleton className='h-[400px] w-full rounded-lg' />}>
          <TravelBackgroundsEditor />
        </Suspense>
      </div>
    </PageContainer>
  );
}
