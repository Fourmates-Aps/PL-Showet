import { redirect } from 'next/navigation';
import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { isAdmin } from '@/lib/adminAuth';
import { PredictionCorrections } from '@/features/fixtures/components/prediction-corrections';

export const metadata = { title: 'Dashboard: Fixtures corrections' };

export default async function FixturesCorrectionsPage() {
  // ADMIN_EMAILS-only (role gate on top of auth) — this edits users' game data.
  if (!(await isAdmin())) redirect('/dashboard/overview');

  return (
    <PageContainer scrollable>
      <div className='flex w-full flex-col space-y-4'>
        <Heading
          title='Prediction corrections'
          description='Find a member, fix their prediction for a match, and rescore it. Edits to already-played matches are logged.'
        />
        <Separator />
        <PredictionCorrections />
      </div>
    </PageContainer>
  );
}
