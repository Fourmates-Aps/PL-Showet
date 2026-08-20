import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { getClubs } from '@/lib/clubs';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export interface TravelBackground {
  club: string;
  name: string;
  image: string | null;
}

export interface TravelBackgroundsResponse {
  clubs: TravelBackground[];
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// GET — every club with its current Rejser background image (if any).
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin.from('travel_club_backgrounds').select('club, image');
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const byClub = new Map((data ?? []).map((r: { club: string; image: string | null }) => [r.club, r.image]));

    /* The club list comes from the clubs table, so a club an admin adds gets a
       background slot here without a code change. */
    const clubs: TravelBackground[] = (await getClubs())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(({ code, name }) => ({ club: code, name, image: byClub.get(code) ?? null }));

    return NextResponse.json({ success: true, data: { clubs } satisfies TravelBackgroundsResponse });
  } catch (error) {
    console.error('API Error (rejser/club-backgrounds GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — upsert one club's Rejser background image (empty clears it).
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as { club?: string; image?: string | null };
    if (!body.club) {
      return NextResponse.json({ error: 'club is required' }, { status: 400 });
    }

    const image = body.image?.trim() || null;
    if (!image) {
      const { error } = await supabaseAdmin.from('travel_club_backgrounds').delete().eq('club', body.club);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, data: { cleared: true } });
    }

    const { error } = await supabaseAdmin
      .from('travel_club_backgrounds')
      .upsert({ club: body.club, image, updated_at: new Date().toISOString() }, { onConflict: 'club' });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (rejser/club-backgrounds PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — remove one club's Rejser background (?club=CODE).
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const club = new URL(request.url).searchParams.get('club');
    if (!club) {
      return NextResponse.json({ error: 'club is required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('travel_club_backgrounds').delete().eq('club', club);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error('API Error (rejser/club-backgrounds DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
