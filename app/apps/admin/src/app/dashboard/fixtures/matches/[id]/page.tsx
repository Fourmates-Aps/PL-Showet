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
import { isAdmin } from '@/lib/adminAuth';

export const metadata = { title: 'Dashboard: Fixtures – Match' };

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function MatchDetailPage(props: PageProps) {
  const { id } = await props.params;

  const { data: match, error } = await supabase
    .from('fixtures_matches')
    .select('id, round_id, home, away, home_score, away_score, motw, state, score_locked')
    .eq('id', id)
    .single();

  if (error || !match) {
    notFound();
  }

  const didMatchStart = typeof match.state === "number" && match.state > 1;
  const canCorrectScore = didMatchStart && (await isAdmin());

  // Correct a wrong Sportmonks result. Saving rescores every guess on the match
  // (DB trigger) and, when locked, the update job never overwrites it again.
  async function updateScore(formData: FormData) {
    'use server';
    // ADMIN_EMAILS-only: this changes every member's points for the match.
    if (!(await isAdmin())) throw new Error('Forbidden');
    const home = Number(formData.get('home_score'));
    const away = Number(formData.get('away_score'));
    if (![home, away].every((n) => Number.isInteger(n) && n >= 0 && n <= 30)) {
      throw new Error('Scores must be whole numbers between 0 and 30');
    }
    const locked = formData.get('score_locked') === 'on';

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error('Missing Supabase environment variables');
    }
    const admin = createClient(url, serviceKey);
    const { error: updateError } = await admin
      .from('fixtures_matches')
      .update({ home_score: home, away_score: away, score_locked: locked })
      .eq('id', id);
    if (updateError) {
      throw new Error(updateError.message);
    }
    revalidatePath(`/dashboard/fixtures/matches/${id}`);
    redirect(`/dashboard/fixtures/matches/${id}`);
  }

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
            {canCorrectScore && (
              <div className='rounded-lg border bg-card p-4 md:col-span-2 lg:col-span-3'>
                <div className='text-sm text-muted-foreground'>
                  Correct result {match.score_locked ? '(locked — Sportmonks updates ignored)' : '(follows Sportmonks)'}
                </div>
                <form action={updateScore} className='mt-2 flex flex-wrap items-center gap-2'>
                  <label className='text-sm'>{match.home}</label>
                  <input type='number' name='home_score' min={0} max={30} required defaultValue={match.home_score}
                    className='w-16 rounded-md border bg-background px-2 py-1 text-sm' />
                  <span>–</span>
                  <input type='number' name='away_score' min={0} max={30} required defaultValue={match.away_score}
                    className='w-16 rounded-md border bg-background px-2 py-1 text-sm' />
                  <label className='text-sm'>{match.away}</label>
                  <label className='ml-4 flex items-center gap-1 text-sm'>
                    <input type='checkbox' name='score_locked' defaultChecked />
                    Lock (stop Sportmonks overwriting it)
                  </label>
                  <button type='submit' className='inline-flex items-center rounded-md border px-2 py-1 text-sm'>
                    Save and rescore
                  </button>
                </form>
                <p className='mt-2 text-xs text-muted-foreground'>
                  Saving recalculates every member&apos;s points for this match and the standings. Untick Lock to hand the match back to Sportmonks.
                </p>
              </div>
            )}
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


