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

export interface WheelSegment {
  id: string;
  label: string;
  is_win: boolean;
  color: string | null;
  weight: number;
  sort_order: number;
  active: boolean;
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// GET — all segments, ordered.
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('wheel_segments')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { segments: data ?? [] } });
  } catch (error) {
    console.error('API Error (wheel segments GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function normalize(body: Partial<WheelSegment>) {
  const label = (body.label ?? '').trim();
  const weightNum = typeof body.weight === 'number' ? body.weight : parseInt(String(body.weight), 10);
  return {
    label,
    is_win: body.is_win ?? false,
    color: body.color?.trim() || null,
    weight: Number.isFinite(weightNum) && weightNum > 0 ? Math.floor(weightNum) : 1,
    sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
    active: body.active ?? true
  };
}

// POST — create a segment.
export async function POST(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<WheelSegment>;
    const fields = normalize(body);
    if (!fields.label) {
      return NextResponse.json({ error: 'Label is required' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin.from('wheel_segments').insert(fields).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('API Error (wheel segments POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — update a segment (body includes id).
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<WheelSegment>;
    if (!body.id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }
    const fields = normalize(body);
    if (!fields.label) {
      return NextResponse.json({ error: 'Label is required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('wheel_segments').update(fields).eq('id', body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (wheel segments PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — remove a segment (?id=…).
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const { error } = await supabaseAdmin.from('wheel_segments').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error('API Error (wheel segments DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
