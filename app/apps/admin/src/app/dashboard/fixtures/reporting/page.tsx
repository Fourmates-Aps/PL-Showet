import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { FixturesReporting } from '@/features/fixtures/components/fixtures-reporting';

export const metadata = {
  title: 'Dashboard: Fixtures reporting'
};

function ReportingSkeleton() {
  return (
    <div className='flex flex-col gap-4'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-[120px] w-full rounded-lg' />
        ))}
      </div>
      <Skeleton className='h-[360px] w-full rounded-lg' />
    </div>
  );
}

export default function FixturesReportingPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Fixtures reporting'
          description='Users, members, and active guesses per round'
        />
        <Separator />
        <Suspense fallback={<ReportingSkeleton />}>
          <FixturesReporting />
        </Suspense>
      </div>
    </PageContainer>
  );
}
