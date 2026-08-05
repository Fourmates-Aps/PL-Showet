import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { MembersOverview } from '@/features/members/components/members-overview';

export const metadata = {
  title: 'Dashboard: Members'
};

function MembersSkeleton() {
  return (
    <div className='flex flex-col gap-4'>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className='h-[120px] w-full rounded-lg' />
        ))}
      </div>
      <div className='grid grid-cols-1 gap-4 lg:grid-cols-3'>
        <Skeleton className='h-[340px] w-full rounded-lg' />
        <Skeleton className='h-[340px] w-full rounded-lg lg:col-span-2' />
      </div>
    </div>
  );
}

export default function MembersPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Members'
          description='Membership across both providers, team support, and monthly revenue'
        />
        <Separator />
        <Suspense fallback={<MembersSkeleton />}>
          <MembersOverview />
        </Suspense>
      </div>
    </PageContainer>
  );
}
