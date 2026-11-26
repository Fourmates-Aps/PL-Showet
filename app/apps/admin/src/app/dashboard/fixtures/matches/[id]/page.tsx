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
    .select('id, number, player_vote_open, player_vote_closes_at')
    .eq('id', roundId)
    .maybeSingle();
  const { count: candidateCount } = await voteAdmin
    .from('fixtures_round_players')
    .select('id', { count: 'exact', head: true })
    .eq('round_id', roundId);

  const closesAt = round?.player_vote_closes_at ? new Date(round.player_vote_closes_at) : null;
  const voteIsOpen = Boolean(round?.player_vote_open) && (!closesAt || closesAt > new Date());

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

  // Open the vote for 24h and push every opted-in member.
  async function openPlayerVote() {
    'use server';
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const cronSecret = process.env.CRON_SECRET;
    if (!url || !serviceKey) {
      throw new Error('Missing Supabase environment variables');
    }
    const admin = createClient(url, serviceKey);
    const closesAtIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const { error: updateError } = await admin
      .from('fixtures_rounds')
      .update({ player_vote_open: true, player_vote_closes_at: closesAtIso })
      .eq('id', roundId);
    if (updateError) {
      throw new Error(updateError.message);
    }
    // Fire the open-notification. Don't fail the open if the push call errors.
    if (cronSecret) {
      try {
        await fetch(`${url}/functions/v1/notify-fixtures-player-vote`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${serviceKey}`,
            'x-cron-secret': cronSecret,
            'Content-Type': 'application/json',
          },
          body: '{}',
        });
      } catch (e) {
        console.error('player-vote open notification failed', e);
      }
    }
    revalidatePath(`/dashboard/fixtures/matches/${id}`);
    redirect(`/dashboard/fixtures/matches/${id}`);
  }

  // Close the vote now.
  async function closePlayerVote() {
    'use server';
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error('Missing Supabase environment variables');
    }
    const admin = createClient(url, serviceKey);
    const { error: updateError } = await admin
      .from('fixtures_rounds')
      .update({ player_vote_open: false })
      .eq('id', roundId);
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

        <div className='rounded-lg border bg-card p-4'>
          <div className='flex items-start justify-between gap-4'>
            <div>
              <h3 className='text-sm font-medium'>Player of the Week vote</h3>
              <p className='mt-1 text-sm text-muted-foreground'>
                Opens automatically ~30&nbsp;min after this round&apos;s last match ends: full squads of every match, 24h window,
                with open &amp; close push notifications. The controls below are a manual override for this round.
              </p>
            </div>
            <div className='text-right text-sm'>
              <div className={voteIsOpen ? 'font-medium text-green-600' : 'font-medium text-muted-foreground'}>
                {voteIsOpen ? 'Vote open' : 'Vote closed'}
              </div>
              <div className='text-muted-foreground'>{candidateCount ?? 0} candidates</div>
              {closesAt && (
                <div className='text-muted-foreground'>
                  {voteIsOpen ? 'Closes' : 'Closed'} {closesAt.toLocaleString('da-DK')}
                </div>
              )}
            </div>
          </div>
          <div className='mt-3 flex flex-wrap items-center gap-2'>
            <form action={syncPlayerVote}>
              <button type='submit' className='inline-flex items-center rounded-md border px-3 py-1.5 text-sm'>
                Sync squads &rarr; candidates
              </button>
            </form>
            {voteIsOpen ? (
              <form action={closePlayerVote}>
                <button type='submit' className='inline-flex items-center rounded-md border px-3 py-1.5 text-sm'>
                  Close vote now
                </button>
              </form>
            ) : (
              <form action={openPlayerVote}>
                <button
                  type='submit'
                  className='inline-flex items-center rounded-md border border-green-600/40 bg-green-600/10 px-3 py-1.5 text-sm font-medium text-green-700'
                >
                  Open vote for 24h + notify
                </button>
              </form>
            )}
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


