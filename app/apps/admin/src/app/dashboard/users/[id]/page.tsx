import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { isAdmin } from '@/lib/adminAuth';
import { UserDetailView } from '@/features/users/components/user-detail';

export const metadata = {
  title: 'Dashboard: User',
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect('/dashboard/overview');
  const { id } = await params;

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col'>
        <UserDetailView id={id} />
      </div>
    </PageContainer>
  );
}
