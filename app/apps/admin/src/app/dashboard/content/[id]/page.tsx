import FormCardSkeleton from '@/components/form-card-skeleton';
import PageContainer from '@/components/layout/page-container';
import { Suspense } from 'react';
import ContentViewPage from '@/features/products/components/content-view-page';

export const metadata = {
  title: 'Dashboard : Content View'
};

type PageProps = { params: Promise<{ id: string }> };

export default async function Page(props: PageProps) {
  const params = await props.params;
  return (
    <PageContainer scrollable>
      <div className='flex-1 space-y-4'>
        <Suspense fallback={<FormCardSkeleton />}>
          <ContentViewPage contentId={params.id} />
        </Suspense>
      </div>
    </PageContainer>
  );
}
