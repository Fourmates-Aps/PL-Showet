import { Suspense } from 'react';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { PodcastCategoryCoversEditor } from '@/features/content/components/podcast-category-covers-editor';

export const metadata = {
  title: 'Dashboard: Podcast categories'
};

export default function PodcastCategoriesPage() {
  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Podcast categories'
          description='Cover image shown on each podcast category tile in the app'
        />
        <Separator />
        <Suspense fallback={<Skeleton className='h-[400px] w-full rounded-lg' />}>
          <PodcastCategoryCoversEditor />
        </Suspense>
      </div>
    </PageContainer>
  );
}
