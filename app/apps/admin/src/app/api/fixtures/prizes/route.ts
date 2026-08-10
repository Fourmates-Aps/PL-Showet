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

export interface RoundPrize {
  seasonId: string;
  roundNumber: number;
  name: string | null;
  price: string | null;
  image: string | null;
  link: string | null;
}

export interface PrizesResponse {
  seasonId: string | null;
  seasonName: string | null;
  rounds: RoundPrize[];
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// GET — every round of the active season with its prize (if any).
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: season } = await supabaseAdmin
      .from('fixtures_seasons')
      .select('id, name')
      .eq('active', true)
      .order('starts_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!season?.id) {
      return NextResponse.json({
        success: true,
        data: { seasonId: null, seasonName: null, rounds: [] } satisfies PrizesResponse
      });
    }

    const [roundsRes, prizesRes] = await Promise.all([
      supabaseAdmin
        .from('fixtures_rounds')
        .select('number')
        .eq('season_id', season.id)
        .order('number', { ascending: true }),
      supabaseAdmin
        .from('fixtures_prizes')
        .select('*')
        .eq('season_id', season.id)
    ]);

    if (roundsRes.error) {
      return NextResponse.json({ error: roundsRes.error.message }, { status: 500 });
    }

    const prizeByRound = new Map(
      (prizesRes.data ?? []).map((p) => [p.round_number, p])
    );

    const rounds: RoundPrize[] = (roundsRes.data ?? [])
      .filter((r) => typeof r.number === 'number')
      .map((r) => {
        const p = prizeByRound.get(r.number as number);
        return {
          seasonId: season.id,
          roundNumber: r.number as number,
          name: p?.name ?? null,
          price: p?.price ?? null,
          image: p?.image ?? null,
          link: p?.link ?? null
        };
      });

    return NextResponse.json({
      success: true,
      data: { seasonId: season.id, seasonName: season.name, rounds } satisfies PrizesResponse
    });
  } catch (error) {
    console.error('API Error (fixtures/prizes GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — upsert (or clear) the prize for one round.
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      seasonId?: string;
      roundNumber?: number;
      name?: string;
      price?: string | null;
      image?: string | null;
      link?: string | null;
    };

    if (!body.seasonId || typeof body.roundNumber !== 'number') {
      return NextResponse.json({ error: 'seasonId and roundNumber are required' }, { status: 400 });
    }

    const trimmedName = (body.name ?? '').trim();
    if (!trimmedName) {
      return NextResponse.json({ error: 'Prize name is required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('fixtures_prizes').upsert(
      {
        season_id: body.seasonId,
        round_number: body.roundNumber,
        name: trimmedName,
        price: body.price?.trim() || null,
        image: body.image?.trim() || null,
        link: body.link?.trim() || null
      },
      { onConflict: 'season_id,round_number' }
    );

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (fixtures/prizes PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — remove the prize for one round (?seasonId=…&roundNumber=…).
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const seasonId = searchParams.get('seasonId');
    const roundNumber = Number(searchParams.get('roundNumber'));

    if (!seasonId || !Number.isFinite(roundNumber)) {
      return NextResponse.json({ error: 'seasonId and roundNumber are required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('fixtures_prizes')
      .delete()
      .eq('season_id', seasonId)
      .eq('round_number', roundNumber);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error('API Error (fixtures/prizes DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
