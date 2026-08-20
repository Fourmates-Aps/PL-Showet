import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { getClubMap } from '@/lib/clubs';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export interface TeamStat {
  club: string;
  name: string;
  count: number;
  pct: number;
}

export interface MemberStatsResponse {
  totalUsers: number;
  members: number; // unified: RevenueCat + legacy
  revenueCat: number; // is_member and not legacy
  legacy: number; // is_legacy_member
  freeUsers: number;
  teams: TeamStat[];
  totalFans: number; // users who picked a club
}

const countExact = async (build: (q: any) => any) => {
  const { count, error } = await build(
    supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true })
  );
  if (error) throw new Error(error.message);
  return count ?? 0;
};

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [totalUsers, revenueCat, legacy, fanOfRes] = await Promise.all([
      countExact((q) => q),
      countExact((q) => q.eq('is_member', true).eq('is_legacy_member', false)),
      countExact((q) => q.eq('is_legacy_member', true)),
      supabaseAdmin.from('admin_stats_profiles_fan_of').select('*')
    ]);

    if (fanOfRes.error) {
      return NextResponse.json(
        { error: `Failed to fetch club distribution: ${fanOfRes.error.message}` },
        { status: 500 }
      );
    }

    const members = revenueCat + legacy;
    const freeUsers = Math.max(0, totalUsers - members);

    const rows = (fanOfRes.data ?? []).filter(
      (r): r is { club: string; total_profiles: number } =>
        !!r.club && typeof r.total_profiles === 'number'
    );
    const totalFans = rows.reduce((acc, r) => acc + (r.total_profiles ?? 0), 0);

    // Names come from the clubs table admins edit, so renaming a club here renames
    // it in the app too. A profile pointing at a club that no longer exists keeps
    // its raw code rather than disappearing from the breakdown.
    const clubsByCode = await getClubMap();

    const teams: TeamStat[] = rows
      .map((r) => ({
        club: r.club,
        name: clubsByCode.get(r.club)?.name ?? r.club,
        count: r.total_profiles ?? 0,
        pct: totalFans > 0 ? (r.total_profiles ?? 0) / totalFans : 0
      }))
      .sort((a, b) => b.count - a.count);

    const response: MemberStatsResponse = {
      totalUsers,
      members,
      revenueCat,
      legacy,
      freeUsers,
      teams,
      totalFans
    };

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error('API Error (members/stats):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
