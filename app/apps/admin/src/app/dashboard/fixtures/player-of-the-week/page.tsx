import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import Link from 'next/link';
import { supabase } from '@/utils/supabase';
import { getRoundsBySeasonId } from '@/lib/rounds';
import { getRoundVoteParticipants } from '@/lib/vote-participants';
import { VoteParticipantsCard } from '@/features/fixtures/components/vote-participants-card';
import { isAdmin } from '@/lib/adminAuth';

export const metadata = { title: 'Dashboard: Player of the Week' };

const ROUTE = '/dashboard/fixtures/player-of-the-week';

export default async function Page({
  searchParams
}: {
  searchParams: Promise<{ season?: string; round?: string }>;
}) {
  const { season: seasonParam, round: roundParam } = await searchParams;

  // All published seasons for the season picker (newest first).
  const { data: seasons } = await supabase
    .from('fixtures_seasons')
    .select('id, name, active')
    .eq('published', true)
    .order('ends_at', { ascending: false });

  const seasonList = seasons ?? [];
  const season =
    (seasonParam && seasonList.find((s) => s.id === seasonParam)) ||
    seasonList.find((s) => s.active) ||
    seasonList[0];

  if (!season) {
    return (
      <PageContainer scrollable={false}>
        <Heading title='Player of the Week' description='' />
        <p className='mt-4 text-sm text-muted-foreground'>No seasons found.</p>
      </PageContainer>
    );
  }

  const rounds = await getRoundsBySeasonId(season.id, {
    column: 'number',
    desc: true
  });

  const selected =
    (roundParam && rounds.find((r) => String(r.number) === roundParam)) ||
    rounds[0];
  const roundId = selected?.id ?? null;

  // Service-role client: vote state, candidate count, MOTW match.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const voteAdmin = createClient(url, serviceKey);

  let voteOpen = false;
  let closesAt: Date | null = null;
  let candidateCount = 0;
  let motwLabel: string | null = null;

  if (roundId) {
    const { data: round } = await voteAdmin
      .from('fixtures_rounds')
      .select('player_vote_open, player_vote_closes_at')
      .eq('id', roundId)
      .maybeSingle();
    closesAt = round?.player_vote_closes_at
      ? new Date(round.player_vote_closes_at)
      : null;
    voteOpen = Boolean(round?.player_vote_open) && (!closesAt || closesAt > new Date());

    const { count } = await voteAdmin
      .from('fixtures_round_players')
      .select('id', { count: 'exact', head: true })
      .eq('round_id', roundId);
    candidateCount = count ?? 0;

    const { data: motw } = await voteAdmin
      .from('fixtures_matches')
      .select('home, away')
      .eq('round_id', roundId)
      .eq('motw', true)
      .maybeSingle();
    motwLabel = motw ? `${motw.home} vs. ${motw.away}` : null;
  }

  // Voters (PII) — role-gate.
  const admin = await isAdmin();
  const voteParticipants = admin && roundId
    ? await getRoundVoteParticipants(roundId)
    : [];

  // Pull the MOTW match's lineup into the round's vote candidates.
  async function syncPlayerVote() {
    'use server';
    if (!(await isAdmin())) throw new Error('Forbidden');
    if (!roundId) return;
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const cronSecret = process.env.CRON_SECRET;
    if (!u || !key || !cronSecret) {
      throw new Error('Missing Supabase/cron environment variables');
    }
    const res = await fetch(`${u}/functions/v1/fixtures-player-sync`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'x-cron-secret': cronSecret,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ round_id: roundId })
    });
    if (!res.ok) {
      throw new Error(`Lineup sync failed: ${await res.text()}`);
    }
    revalidatePath(ROUTE);
  }

  // Open the vote for 24h and push every opted-in member.
  async function openPlayerVote() {
    'use server';
    if (!(await isAdmin())) throw new Error('Forbidden');
    if (!roundId) return;
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const cronSecret = process.env.CRON_SECRET;
    if (!u || !key) {
      throw new Error('Missing Supabase environment variables');
    }
    const admin = createClient(u, key);
    const closesAtIso = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const { error } = await admin
      .from('fixtures_rounds')
      .update({ player_vote_open: true, player_vote_closes_at: closesAtIso })
      .eq('id', roundId);
    if (error) throw new Error(error.message);
    if (cronSecret) {
      try {
        await fetch(`${u}/functions/v1/notify-fixtures-player-vote`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${key}`,
            'x-cron-secret': cronSecret,
            'Content-Type': 'application/json'
          },
          body: '{}'
        });
      } catch (e) {
        console.error('player-vote open notification failed', e);
      }
    }
    revalidatePath(ROUTE);
  }

  // Close the vote now.
  async function closePlayerVote() {
    'use server';
    if (!(await isAdmin())) throw new Error('Forbidden');
    if (!roundId) return;
    const u = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!u || !key) {
      throw new Error('Missing Supabase environment variables');
    }
    const admin = createClient(u, key);
    const { error } = await admin
      .from('fixtures_rounds')
      .update({ player_vote_open: false })
      .eq('id', roundId);
    if (error) throw new Error(error.message);
    revalidatePath(ROUTE);
  }

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <Heading
          title='Player of the Week'
          description='Vælg sæson og runde for at styre afstemningen'
        />
        <Separator />

        {/* Season picker */}
        <div>
          <div className='mb-1 text-xs font-medium uppercase text-muted-foreground'>
            Sæson
          </div>
          <div className='flex flex-wrap gap-2'>
            {seasonList.map((s) => {
              const active = s.id === season.id;
              return (
                <Link
                  key={s.id}
                  href={`${ROUTE}?season=${s.id}`}
                  className={
                    'rounded-md border px-3 py-1.5 text-sm ' +
                    (active
                      ? 'border-primary bg-primary/10 font-medium'
                      : 'hover:bg-muted')
                  }
                >
                  {s.name}
                  {s.active ? ' · I gang' : ''}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Round picker */}
        <div>
          <div className='mb-1 text-xs font-medium uppercase text-muted-foreground'>
            Runde
          </div>
          <div className='flex flex-wrap gap-2'>
            {rounds.length === 0 ? (
              <p className='text-sm text-muted-foreground'>
                Ingen runder i denne sæson.
              </p>
            ) : (
              rounds.map((r) => {
                const active = r.id === roundId;
                return (
                  <Link
                    key={r.id}
                    href={`${ROUTE}?season=${season.id}&round=${r.number}`}
                    className={
                      'rounded-md border px-3 py-1.5 text-sm ' +
                      (active
                        ? 'border-green-600/40 bg-green-600/10 font-medium text-green-700'
                        : 'hover:bg-muted')
                    }
                  >
                    Runde {r.number}
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {!roundId ? null : (
          <>
            {/* Vote control card */}
            <div className='rounded-lg border bg-card p-4'>
              <div className='flex items-start justify-between gap-4'>
                <div>
                  <h3 className='text-sm font-medium'>
                    Player of the Week vote — Runde {selected?.number}
                  </h3>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    Opens automatically ~30&nbsp;min after this round&apos;s last
                    match ends: full squads of every match, 24h window, with open
                    &amp; close push notifications. The controls below are a manual
                    override.
                  </p>
                  <p className='mt-1 text-sm text-muted-foreground'>
                    Match of the Week: {motwLabel ?? '— (set it on the match page)'}
                  </p>
                </div>
                <div className='text-right text-sm'>
                  <div
                    className={
                      voteOpen
                        ? 'font-medium text-green-600'
                        : 'font-medium text-muted-foreground'
                    }
                  >
                    {voteOpen ? 'Vote open' : 'Vote closed'}
                  </div>
                  <div className='text-muted-foreground'>
                    {candidateCount} candidates
                  </div>
                  {closesAt && (
                    <div className='text-muted-foreground'>
                      {voteOpen ? 'Closes' : 'Closed'}{' '}
                      {closesAt.toLocaleString('da-DK')}
                    </div>
                  )}
                </div>
              </div>
              <div className='mt-3 flex flex-wrap items-center gap-2'>
                <form action={syncPlayerVote}>
                  <button
                    type='submit'
                    className='inline-flex items-center rounded-md border px-3 py-1.5 text-sm'
                  >
                    Sync squads &rarr; candidates
                  </button>
                </form>
                {voteOpen ? (
                  <form action={closePlayerVote}>
                    <button
                      type='submit'
                      className='inline-flex items-center rounded-md border px-3 py-1.5 text-sm'
                    >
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

            {/* Voters list + CSV (admin only; renders nothing if no votes) */}
            <VoteParticipantsCard
              participants={voteParticipants}
              roundId={roundId}
            />
          </>
        )}
      </div>
    </PageContainer>
  );
}
