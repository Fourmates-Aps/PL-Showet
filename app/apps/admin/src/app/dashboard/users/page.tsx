import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { isAdmin } from '@/lib/adminAuth';
import { UsersTable } from '@/features/users/components/users-table';

export const metadata = {
  title: 'Dashboard: Users',
};

export default async function Page() {
  // Page-level gate (defence in depth — the API routes enforce it too).
  if (!(await isAdmin())) redirect('/dashboard/overview');

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col space-y-4'>
        <Heading title='User Management' description='Search, view and update users.' />
        <Separator />
        <UsersTable />
      </div>
    </PageContainer>
  );
}
