import 'server-only';
import { createClient } from '@supabase/supabase-js';

// Server-only aggregation for the Fixtures Stats page. Called directly by the
// route handler and by the server component — no HTTP self-call, so there is no
// host-header/cookie forwarding (avoids SSRF).

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export interface FixturesRoundStat {
  roundNumber: number;
  submissions: number;
}

export interface FixturesStatsResponse {
  totalUsers: number;
  members: number;
  freeUsers: number;
  seasonName: string | null;
  currentRound: {
    number: number;
    submissions: number;
    endsAt: string | null;
    published: boolean;
  } | null;
  rounds: FixturesRoundStat[];
}

export async function computeFixturesStats(): Promise<FixturesStatsResponse> {
  const [totalRes, membersRes] = await Promise.all([
    supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }),
    supabaseAdmin
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .or('is_member.eq.true,is_legacy_member.eq.true')
  ]);

  if (totalRes.error || membersRes.error) {
    throw new Error(`Failed to count users: ${(totalRes.error || membersRes.error)?.message}`);
  }

  const totalUsers = totalRes.count ?? 0;
  const members = membersRes.count ?? 0;
  const freeUsers = Math.max(0, totalUsers - members);

  const { data: season } = await supabaseAdmin
    .from('fixtures_seasons')
    .select('id, name')
    .eq('active', true)
    .order('starts_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  let currentRound: FixturesStatsResponse['currentRound'] = null;
  let rounds: FixturesRoundStat[] = [];

  if (season?.id) {
    const { data: roundStats } = await supabaseAdmin
      .from('admin_stats_fixtures_rounds')
      .select('*')
      .eq('season_id', season.id)
      .order('round_number', { ascending: true });

    rounds = (roundStats ?? [])
      .filter((r) => typeof r.round_number === 'number')
      .map((r) => ({ roundNumber: r.round_number as number, submissions: r.submissions ?? 0 }));

    let round =
      (
        await supabaseAdmin
          .from('fixtures_rounds')
          .select('id, number, ends_at, published, active')
          .eq('season_id', season.id)
          .eq('active', true)
          .limit(1)
          .maybeSingle()
      ).data ?? null;

    if (!round) {
      round =
        (
          await supabaseAdmin
            .from('fixtures_rounds')
            .select('id, number, ends_at, published, active')
            .eq('season_id', season.id)
            .eq('published', true)
            .order('number', { ascending: false })
            .limit(1)
            .maybeSingle()
        ).data ?? null;
    }

    if (round) {
      const stat = (roundStats ?? []).find((r) => r.round_id === round!.id);
      currentRound = {
        number: round.number ?? 0,
        submissions: stat?.submissions ?? 0,
        endsAt: round.ends_at,
        published: !!round.published
      };
    }
  }

  return {
    totalUsers,
    members,
    freeUsers,
    seasonName: season?.name ?? null,
    currentRound,
    rounds
  };
}
