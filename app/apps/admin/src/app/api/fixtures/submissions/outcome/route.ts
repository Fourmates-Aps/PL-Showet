import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const matchId = searchParams.get('match_id');

  if (!matchId) {
    return NextResponse.json(
      { success: false, error: 'Missing match_id' },
      { status: 400 }
    );
  }

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data, error } = await admin
      .from('fixtures_submissions')
      .select('home_score, away_score')
      .eq('match_id', matchId);

    if (error) {
      throw new Error(error.message);
    }

    // Fetch match teams for tooltip labels
    const { data: match, error: matchError } = await admin
      .from('fixtures_matches')
      .select('home, away')
      .eq('id', matchId)
      .single();
    if (matchError) {
      throw new Error(matchError.message);
    }

    let home = 0;
    let draw = 0;
    let away = 0;
    for (const row of data || []) {
      if (row.home_score > row.away_score) home += 1;
      else if (row.home_score < row.away_score) away += 1;
      else draw += 1;
    }

    const result = [
      { label: 'Home win', key: 'home_win', count: home },
      { label: 'Draw', key: 'draw', count: draw },
      { label: 'Away win', key: 'away_win', count: away }
    ];

    return NextResponse.json({
      success: true,
      home: match?.home ?? null,
      away: match?.away ?? null,
      data: result
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message ?? 'Unknown error' },
      { status: 500 }
    );
  }
}


