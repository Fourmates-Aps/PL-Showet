import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { mondayNoonCopenhagen } from '@/lib/draw-schedule';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export type PrizeStatus = 'scheduled' | 'drawing' | 'completed' | 'cancelled';

export interface PrizeRow {
  id: string;
  title: string;
  description: string;
  image: string | null;
  draw_time: string;
  status: PrizeStatus;
  created_at: string;
  winner_name: string | null;
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}


// GET — all prizes, newest draw first, with winner (if drawn).
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('prizes')
      .select('id, title, description, image, draw_time, status, created_at, draw_results(winner_name)')
      .order('draw_time', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const prizes: PrizeRow[] = (data ?? []).map((p: any) => ({
      id: p.id,
      title: p.title,
      description: p.description,
      image: p.image,
      draw_time: p.draw_time,
      status: p.status,
      created_at: p.created_at,
      winner_name: p.draw_results?.winner_name ?? null
    }));

    return NextResponse.json({ success: true, data: { prizes } });
  } catch (error) {
    console.error('API Error (prizes GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function validate(body: Partial<PrizeRow>) {
  const title = (body.title ?? '').trim();
  if (!title) return { error: 'Title is required' as const };

  // draw_time is optional on the wire: the admin picker sends a UTC ISO string,
  // but a missing/blank value is allowed so POST can fall back to a default.
  const fields: { title: string; description: string; image: string | null; draw_time?: string } = {
    title,
    description: (body.description ?? '').trim(),
    image: body.image?.trim() || null
  };

  if (body.draw_time != null && `${body.draw_time}`.trim() !== '') {
    const when = new Date(body.draw_time);
    if (Number.isNaN(when.getTime())) return { error: 'Invalid draw date/time' as const };
    fields.draw_time = when.toISOString();
  }

  return { fields };
}

// POST — schedule a new prize. The admin picks the draw's date/time (sent as a
// UTC ISO draw_time). If none is provided we fall back to the next free Monday
// 12:00 (Europe/Copenhagen) so older callers keep working.
export async function POST(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<PrizeRow>;
    const v = validate(body);
    if (v.error) return NextResponse.json({ error: v.error }, { status: 400 });

    let drawTime = v.fields.draw_time;
    if (!drawTime) {
      // No explicit time: queue behind existing scheduled prizes on Mondays.
      const { count } = await supabaseAdmin
        .from('prizes')
        .select('id', { head: true, count: 'exact' })
        .eq('status', 'scheduled');
      drawTime = mondayNoonCopenhagen(count ?? 0);
    }

    const { data, error } = await supabaseAdmin
      .from('prizes')
      .insert({ ...v.fields, draw_time: drawTime, status: 'scheduled' })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('API Error (prizes POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — edit a prize (title, description, image and draw date/time). Only
// scheduled prizes can be edited; a draw that has started or completed is locked.
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<PrizeRow>;
    if (!body.id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
    const v = validate(body);
    if (v.error) return NextResponse.json({ error: v.error }, { status: 400 });

    const { data: existing, error: readErr } = await supabaseAdmin
      .from('prizes')
      .select('status')
      .eq('id', body.id)
      .single();
    if (readErr) return NextResponse.json({ error: readErr.message }, { status: 500 });
    if (existing.status !== 'scheduled') {
      return NextResponse.json({ error: 'Only scheduled prizes can be edited' }, { status: 409 });
    }

    const { error } = await supabaseAdmin.from('prizes').update(v.fields).eq('id', body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (prizes PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — cancel a prize (?id=…). Only scheduled or cancelled prizes.
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const { data: existing, error: readErr } = await supabaseAdmin
      .from('prizes')
      .select('status')
      .eq('id', id)
      .single();
    if (readErr) return NextResponse.json({ error: readErr.message }, { status: 500 });
    if (existing.status === 'drawing' || existing.status === 'completed') {
      return NextResponse.json({ error: 'A completed or in-progress draw cannot be deleted' }, { status: 409 });
    }

    const { error } = await supabaseAdmin.from('prizes').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error('API Error (prizes DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
