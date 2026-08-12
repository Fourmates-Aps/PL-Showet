import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { CollectionsEditor } from '@/features/content/components/collections-editor';

export const metadata = {
  title: 'Dashboard: Podcast categories'
};

export default function PodcastCategoriesPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Podcast categories'
          description='Create, edit and remove the podcast categories (collections) shown as browse tiles in the app'
        />
        <Separator />
        <Suspense fallback={<Skeleton className='h-[400px] w-full rounded-lg' />}>
          <CollectionsEditor />
        </Suspense>
      </div>
    </PageContainer>
  );
}
