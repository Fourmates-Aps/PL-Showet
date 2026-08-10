import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export interface DrawWinnerRow {
  id: string;
  prize_id: string;
  executed_at: string;
  prize_title: string;
  winner_name: string | null;
  winner_email: string | null;
  total_participants: number | null;
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// GET — draw results (winners) with prize + audit, newest first.
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('draw_results')
      .select('id, prize_id, executed_at, winner_name, winner_email, audit_log, prizes!inner(title)')
      .not('winner_user_id', 'is', null)
      .order('executed_at', { ascending: false })
      .limit(200);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const winners: DrawWinnerRow[] = (data ?? []).map((r: any) => ({
      id: r.id,
      prize_id: r.prize_id,
      executed_at: r.executed_at,
      prize_title: r.prizes?.title ?? 'Prize',
      winner_name: r.winner_name,
      winner_email: r.winner_email,
      total_participants: r.audit_log?.total_participants ?? null
    }));

    return NextResponse.json({ success: true, data: { winners } });
  } catch (error) {
    console.error('API Error (draw results GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST — re-run a draw. Safeguarded: only completed/cancelled prizes can be re-armed.
// Clears the previous result and re-schedules for immediate execution by the cron.
export async function POST(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as { prize_id?: string };
    if (!body.prize_id) return NextResponse.json({ error: 'prize_id is required' }, { status: 400 });

    const { data: prize, error: readErr } = await supabaseAdmin
      .from('prizes')
      .select('status')
      .eq('id', body.prize_id)
      .single();
    if (readErr) return NextResponse.json({ error: readErr.message }, { status: 500 });
    if (prize.status !== 'completed' && prize.status !== 'cancelled') {
      return NextResponse.json({ error: 'Only a completed or cancelled draw can be re-run' }, { status: 409 });
    }

    const { error: delErr } = await supabaseAdmin.from('draw_results').delete().eq('prize_id', body.prize_id);
    if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 });

    const { error: updErr } = await supabaseAdmin
      .from('prizes')
      .update({ status: 'scheduled', draw_time: new Date().toISOString() })
      .eq('id', body.prize_id);
    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    // The scheduled cron only runs Monday noon, so trigger the draw immediately.
    const { error: runErr } = await supabaseAdmin.rpc('execute_due_draws');
    if (runErr) return NextResponse.json({ error: runErr.message }, { status: 500 });

    return NextResponse.json({ success: true, data: { rearmed: true } });
  } catch (error) {
    console.error('API Error (draw rerun POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
