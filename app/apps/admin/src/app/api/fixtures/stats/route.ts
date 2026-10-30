import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { computeFixturesStats } from '@/lib/fixtures-stats-data';

export type { FixturesStatsResponse, FixturesRoundStat } from '@/lib/fixtures-stats-data';

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const data = await computeFixturesStats();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('API Error (fixtures/stats):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
