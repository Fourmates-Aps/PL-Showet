import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { DataTableSkeleton } from '@/components/ui/table/data-table-skeleton';
import { searchParamsCache, serialize } from '@/lib/searchparams';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SearchParams } from 'nuqs/server';
import { Suspense } from 'react';
import NotificationsListingPage from '@/features/notifications/components/notifications-listing';
import { NotificationsStats } from '@/features/notifications/components/notifications-stats';
import Link from 'next/link';
import { IconPlus } from '@tabler/icons-react';
import { Skeleton } from '@/components/ui/skeleton';

export const metadata = {
  title: 'Dashboard: Notifications'
};

type pageProps = {
  searchParams: Promise<SearchParams>;
};

export default async function Page(props: pageProps) {
  const searchParams = await props.searchParams;
  // Allow nested RSCs to access the search params (in a type-safe way)
  searchParamsCache.parse(searchParams);

  // This key is used for invoke suspense if any of the search params changed (used for filters).
  const key = serialize({ ...searchParams });

  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading
            title='Notifications'
            description='Delivery logs'
          />
          <Link
            href='/dashboard/notifications/new'
            className={cn(buttonVariants({ variant: 'success' }), 'text-xs md:text-sm')}
          >
            <IconPlus className='mr-2 h-4 w-4' />Add New
          </Link>
        </div>
        <Separator />
        <Suspense
          fallback={
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7'>
              <div className='col-span-1 md:col-span-1 lg:col-span-2'>
                <Skeleton className='h-[350px] w-full rounded-lg' />
              </div>
              <div className='col-span-1 md:col-span-1 lg:col-span-5'>
                <Skeleton className='h-[350px] w-full rounded-lg' />
              </div>
            </div>
          }
        >
          <NotificationsStats />
        </Suspense>
        <div className='relative flex h-[320px] flex-col'>
          <Suspense
            key={key}
            fallback={
              <DataTableSkeleton columnCount={4} rowCount={8} filterCount={0} />
            }
          >
            <NotificationsListingPage />
          </Suspense>
        </div>
      </div>
    </PageContainer>
  );
}


