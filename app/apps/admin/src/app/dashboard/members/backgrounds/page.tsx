import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ClubBackgroundsEditor } from '@/features/members/components/club-backgrounds-editor';

export const metadata = {
  title: 'Dashboard: Membership card backgrounds'
};

export default function CardBackgroundsPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Card backgrounds'
          description='Background image behind the digital membership card, per club'
        />
        <Separator />
        <Suspense fallback={<Skeleton className='h-[400px] w-full rounded-lg' />}>
          <ClubBackgroundsEditor />
        </Suspense>
      </div>
    </PageContainer>
  );
}
