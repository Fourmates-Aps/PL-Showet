import PageContainer from '@/components/layout/page-container';
import { Heading } from '@/components/ui/heading';
import { Separator } from '@/components/ui/separator';
import { getMatchesByRoundId } from '@/lib/matches';
import FixturesMatchesTable from '@/features/fixtures/components/fixtures-matches-table';
import type { MatchRow } from '@/features/fixtures/components/matches-columns';
import { isAdmin } from '@/lib/adminAuth';
import { supabase } from '@/utils/supabase';
import { notFound } from 'next/navigation';
import PublishRoundButton from '@/features/fixtures/components/PublishRoundButton';
import { createClient } from '@supabase/supabase-js';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

export const metadata = { title: 'Dashboard: Fixtures – Round' };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Fetch round to display its number in title
  const { data: round } = await supabase
    .from('fixtures_rounds')
    .select('id, number, published')
    .eq('id', id)
    .maybeSingle();

  if (!round) {
    notFound();
  }

  const matches = await getMatchesByRoundId(id);

  async function publishRound() {
    'use server';
    if (!(await isAdmin())) throw new Error('Forbidden');
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error('Missing Supabase environment variables');
    }
    const admin = createClient(url, serviceKey);
    const { error: updateError } = await admin
      .from('fixtures_rounds')
      .update({ published: true })
      .eq('id', id);
    if (updateError) {
      throw new Error(updateError.message);
    }
    revalidatePath(`/dashboard/fixtures/rounds/${id}`);
    redirect(`/dashboard/fixtures/rounds/${id}`);
  }

  return (
    <PageContainer scrollable={false}>
      <div className='flex flex-1 flex-col space-y-4'>
        <div className='flex items-start justify-between'>
          <Heading title={`Round ${round.number}`} description="" />
          {!round.published && (
            <PublishRoundButton onPublish={publishRound} />
          )}
        </div>
        <Separator />
        <FixturesMatchesTable data={matches as MatchRow[]} />
      </div>
    </PageContainer>
  );
}

