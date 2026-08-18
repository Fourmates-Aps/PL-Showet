import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { isAdmin } from '@/lib/adminAuth';
import { RcResyncPanel } from '@/features/rc-resync/components/rc-resync-panel';

export const metadata = {
  title: 'Dashboard: RevenueCat Sync',
};

export default async function Page() {
  if (!(await isAdmin())) redirect('/dashboard/overview');

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col space-y-4'>
        <Heading title='RevenueCat Sync' description='Reconcile membership with RevenueCat — run now or let the nightly job handle it.' />
        <Separator />
        <RcResyncPanel />
      </div>
    </PageContainer>
  );
}
