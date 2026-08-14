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

export interface MainPrize {
  id: string;
  rank: number;
  name: string;
  price: string | null;
  image: string | null;
  link: string | null;
}

export interface MainPrizesResponse {
  prizes: MainPrize[];
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// GET — the main season prizes, ordered by rank (1st, 2nd, 3rd …).
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('fixtures_main_prizes')
      .select('id, rank, name, price, image, link')
      .order('rank', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const prizes: MainPrize[] = (data ?? []).map(
      (r: { id: string; rank: number | null; name: string | null; price: string | null; image: string | null; link: string | null }) => ({
        id: r.id,
        rank: r.rank ?? 0,
        name: r.name ?? '',
        price: r.price ?? null,
        image: r.image ?? null,
        link: r.link ?? null
      })
    );

    return NextResponse.json({ success: true, data: { prizes } satisfies MainPrizesResponse });
  } catch (error) {
    console.error('API Error (fixtures/main-prizes GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST — create a new main prize (next rank after the current max).
export async function POST() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: existing } = await supabaseAdmin.from('fixtures_main_prizes').select('rank');
    const nextRank = Math.max(0, ...(existing ?? []).map((r: { rank: number | null }) => r.rank ?? 0)) + 1;

    const { data, error } = await supabaseAdmin
      .from('fixtures_main_prizes')
      .insert({ rank: nextRank, name: '' })
      .select('id')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { id: data?.id, rank: nextRank } });
  } catch (error) {
    console.error('API Error (fixtures/main-prizes POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — update one prize's editable fields.
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      id?: string;
      rank?: number;
      name?: string;
      price?: string | null;
      image?: string | null;
      link?: string | null;
    };
    if (!body.id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
    if (body.name !== undefined && !body.name.trim()) {
      return NextResponse.json({ error: 'Name cannot be empty' }, { status: 400 });
    }

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.rank !== undefined) update.rank = Number(body.rank) || 0;
    if (body.name !== undefined) update.name = body.name.trim();
    if (body.price !== undefined) update.price = body.price?.trim() || null;
    if (body.image !== undefined) update.image = body.image?.trim() || null;
    if (body.link !== undefined) update.link = body.link?.trim() || null;

    const { error } = await supabaseAdmin.from('fixtures_main_prizes').update(update).eq('id', body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (fixtures/main-prizes PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — remove one prize (?id=).
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const { error } = await supabaseAdmin.from('fixtures_main_prizes').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error('API Error (fixtures/main-prizes DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
