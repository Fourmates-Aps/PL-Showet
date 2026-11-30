import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { notFound } from 'next/navigation';
import { supabase } from '@/utils/supabase';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { fixturesMatchStateToReadableFormat } from 'auth/types';
import MatchSubmissionsChart from '@/features/fixtures/components/match-submissions-chart';
import MatchOutcomeChart from '@/features/fixtures/components/match-outcome-chart';

export const metadata = { title: 'Dashboard: Fixtures – Match' };

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function MatchDetailPage(props: PageProps) {
  const { id } = await props.params;

  const { data: match, error } = await supabase
    .from('fixtures_matches')
    .select('id, round_id, home, away, home_score, away_score, motw, state')
    .eq('id', id)
    .single();

  if (error || !match) {
    notFound();
  }

  const didMatchStart = typeof match.state === "number" && match.state > 1;

  async function updateMotw(formData: FormData) {
    'use server';
    const motwValue = formData.get('motw');
    const next = String(motwValue) === 'true';

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error('Missing Supabase environment variables');
    }
    const admin = createClient(url, serviceKey);
    const { error: updateError } = await admin
      .from('fixtures_matches')
      .update({ motw: next })
      .eq('id', id);
    if (updateError) {
      throw new Error(updateError.message);
    }
    revalidatePath(`/dashboard/fixtures/matches/${id}`);
    redirect(`/dashboard/fixtures/matches/${id}`);
  }

  return (
    <PageContainer scrollable>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title={`${match.home} vs. ${match.away}`} description={fixturesMatchStateToReadableFormat[match.state] ?? match.state} />
        </div>
        <Separator />
        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-3'>
          <DetailItem label='Home' value={String(match.home)} />
          <DetailItem label='Away' value={String(match.away)} />
          {didMatchStart ? (
            <DetailItem label='MOTW' value={match.motw ? 'True' : 'False'} />
          ) : (
            <div className='rounded-lg border bg-card p-4'>
              <div className='text-sm text-muted-foreground'>MOTW</div>
              <form action={updateMotw} className='mt-1 flex items-center gap-2'>
                <select
                  name='motw'
                  defaultValue={match.motw ? 'true' : 'false'}
                  className='rounded-md border px-2 py-1 text-sm bg-background'
                >
                  <option value='true'>True</option>
                  <option value='false'>False</option>
                </select>
                <button
                  type='submit'
                  className='inline-flex items-center rounded-md border px-2 py-1 text-sm'
                >
                  Save
                </button>
              </form>
            </div>
          )}
          {didMatchStart && (
            <>
            <DetailItem label='Home Score' value={String(match.home_score)} />
            <DetailItem label='Away Score' value={String(match.away_score)} />
            <DetailItem label='State' value={fixturesMatchStateToReadableFormat[match.state] ?? String(match.state)} />
            </>
          )}
        </div>

        <div className='grid gap-4 xl:grid-cols-3'>
          <div className='rounded-lg border bg-card p-4 xl:col-span-2'>
            <h3 className='mb-2 text-sm font-medium'>Top predicted scores</h3>
            <MatchSubmissionsChart matchId={id} />
          </div>
          <div className='rounded-lg border bg-card p-4'>
            <h3 className='mb-2 text-sm font-medium'>Predicted outcome</h3>
            <MatchOutcomeChart matchId={id} home={match.home} away={match.away} />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-lg border bg-card p-4'>
      <div className='text-sm text-muted-foreground'>{label}</div>
      <div className='mt-1 text-base font-medium'>{value}</div>
    </div>
  );
}


