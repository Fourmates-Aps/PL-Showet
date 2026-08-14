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

export interface Benefit {
  id: string;
  position: number;
  text: string;
  image: string | null;
  fit: 'cover' | 'contain';
  scale: number | null;
}

export interface BenefitsResponse {
  benefits: Benefit[];
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// GET — the membership benefits, ordered by position (1, 2, 3 …).
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('membership_benefits')
      .select('id, position, text, image, fit, scale')
      .order('position', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const benefits: Benefit[] = (data ?? []).map(
      (r: { id: string; position: number | null; text: string | null; image: string | null; fit: string | null; scale: number | null }) => ({
        id: r.id,
        position: r.position ?? 0,
        text: r.text ?? '',
        image: r.image ?? null,
        fit: r.fit === 'contain' ? 'contain' : 'cover',
        scale: r.scale ?? null
      })
    );

    return NextResponse.json({ success: true, data: { benefits } satisfies BenefitsResponse });
  } catch (error) {
    console.error('API Error (membership/benefits GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST — create a new benefit at the end (next position after the current max).
export async function POST() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: existing } = await supabaseAdmin.from('membership_benefits').select('position');
    const nextPosition = Math.max(0, ...(existing ?? []).map((r: { position: number | null }) => r.position ?? 0)) + 1;

    const { data, error } = await supabaseAdmin
      .from('membership_benefits')
      .insert({ position: nextPosition, text: '', fit: 'cover' })
      .select('id')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { id: data?.id, position: nextPosition } });
  } catch (error) {
    console.error('API Error (membership/benefits POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — update one benefit's editable fields, or reorder the whole list.
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      id?: string;
      text?: string;
      image?: string | null;
      fit?: string;
      scale?: number | null;
      // Reorder payload: full ordered list of ids.
      order?: string[];
    };

    // Reorder branch: persist the new position of every id in the array.
    if (Array.isArray(body.order)) {
      const updates = body.order.map((id, index) =>
        supabaseAdmin.from('membership_benefits').update({ position: index + 1, updated_at: new Date().toISOString() }).eq('id', id)
      );
      const results = await Promise.all(updates);
      const failed = results.find((r) => r.error);
      if (failed?.error) return NextResponse.json({ error: failed.error.message }, { status: 500 });
      return NextResponse.json({ success: true, data: { reordered: true } });
    }

    if (!body.id) return NextResponse.json({ error: 'id is required' }, { status: 400 });
    if (body.text !== undefined && !body.text.trim()) {
      return NextResponse.json({ error: 'Text cannot be empty' }, { status: 400 });
    }

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.text !== undefined) update.text = body.text.trim();
    if (body.image !== undefined) update.image = body.image?.trim() || null;
    if (body.fit !== undefined) update.fit = body.fit === 'contain' ? 'contain' : 'cover';
    if (body.scale !== undefined) update.scale = body.scale ?? null;

    const { error } = await supabaseAdmin.from('membership_benefits').update(update).eq('id', body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (membership/benefits PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — remove one benefit (?id=).
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const { error } = await supabaseAdmin.from('membership_benefits').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error('API Error (membership/benefits DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
