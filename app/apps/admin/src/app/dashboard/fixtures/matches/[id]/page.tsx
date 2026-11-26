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

  // Player-of-the-Week vote lives on the round, but is driven from its MOTW match.
  const roundId = match.round_id;
  const adminUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const adminKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const voteAdmin = createClient(adminUrl, adminKey);
  const { data: round } = await voteAdmin
    .from('fixtures_rounds')
    .select('id, number, player_vote_open')
    .eq('id', roundId)
    .maybeSingle();
  const { count: candidateCount } = await voteAdmin
    .from('fixtures_round_players')
    .select('id', { count: 'exact', head: true })
    .eq('round_id', roundId);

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

  // Pull this match's lineup from Sportmonks into the round's vote candidates.
  async function syncPlayerVote() {
    'use server';
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const cronSecret = process.env.CRON_SECRET;
    if (!url || !serviceKey || !cronSecret) {
      throw new Error('Missing Supabase/cron environment variables');
    }
    const res = await fetch(`${url}/functions/v1/fixtures-player-sync`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        'x-cron-secret': cronSecret,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ round_id: roundId }),
    });
    if (!res.ok) {
      throw new Error(`Lineup sync failed: ${await res.text()}`);
    }
    revalidatePath(`/dashboard/fixtures/matches/${id}`);
    redirect(`/dashboard/fixtures/matches/${id}`);
  }

  // Open / close the player vote for this match's round.
  async function togglePlayerVote(formData: FormData) {
    'use server';
    const next = String(formData.get('open')) === 'true';
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error('Missing Supabase environment variables');
    }
    const admin = createClient(url, serviceKey);
    const { error: updateError } = await admin
      .from('fixtures_rounds')
      .update({ player_vote_open: next })
      .eq('id', roundId);
    if (updateError) {
      throw new Error(updateError.message);
    }
    revalidatePath(`/dashboard/fixtures/matches/${id}`);
    redirect(`/dashboard/fixtures/matches/${id}`);
  }

  return (
    <PageContainer scrollable={false}>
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

        <div className='rounded-lg border bg-card p-4'>
          <div className='flex items-start justify-between gap-4'>
            <div>
              <h3 className='text-sm font-medium'>Player of the Week vote</h3>
              <p className='mt-1 text-sm text-muted-foreground'>
                Candidates are this match&apos;s lineup. {match.motw ? '' : 'Set MOTW first for this to be the week’s vote.'}
              </p>
            </div>
            <div className='text-right text-sm'>
              <div className={round?.player_vote_open ? 'font-medium text-green-600' : 'font-medium text-muted-foreground'}>
                {round?.player_vote_open ? 'Vote open' : 'Vote closed'}
              </div>
              <div className='text-muted-foreground'>{candidateCount ?? 0} candidates</div>
            </div>
          </div>
          <div className='mt-3 flex flex-wrap items-center gap-2'>
            <form action={syncPlayerVote}>
              <button type='submit' className='inline-flex items-center rounded-md border px-3 py-1.5 text-sm'>
                Sync lineup &rarr; candidates
              </button>
            </form>
            <form action={togglePlayerVote} className='flex items-center gap-2'>
              <select
                name='open'
                defaultValue={round?.player_vote_open ? 'true' : 'false'}
                className='rounded-md border bg-background px-2 py-1 text-sm'
              >
                <option value='true'>Open</option>
                <option value='false'>Closed</option>
              </select>
              <button type='submit' className='inline-flex items-center rounded-md border px-3 py-1.5 text-sm'>
                Save
              </button>
            </form>
          </div>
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


