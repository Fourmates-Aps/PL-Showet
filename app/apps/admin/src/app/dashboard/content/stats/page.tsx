import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { PodcastStats } from '@/features/content/components/podcast-stats';

export const metadata = {
  title: 'Dashboard: Podcast Stats'
};

function StatsSkeleton() {
  return (
    <div className='flex flex-col gap-6'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-[120px] w-full rounded-lg' />
        ))}
      </div>
      <Skeleton className='h-[300px] w-full rounded-lg' />
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        <Skeleton className='h-[320px] w-full rounded-lg' />
        <Skeleton className='h-[320px] w-full rounded-lg' />
      </div>
    </div>
  );
}

export default function PodcastStatsPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Podcast Stats'
          description='Afspilninger, lyttetid, medlem-vs-gratis og katalog-overblik'
        />
        <Separator />
        <Suspense fallback={<StatsSkeleton />}>
          <PodcastStats />
        </Suspense>
      </div>
    </PageContainer>
  );
}
