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

export interface DiscountCode {
  id: string;
  name: string;
  headline: string;
  code: string | null;
  image: string | null;
  image_mode: string;
  href: string | null;
  sort_order: number;
  active: boolean;
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// GET — all discount codes, ordered.
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('discount_codes')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { codes: data ?? [] } });
  } catch (error) {
    console.error('API Error (rabatkoder GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST — create a new discount code.
export async function POST(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<DiscountCode>;
    const name = (body.name ?? '').trim();
    const headline = (body.headline ?? '').trim();
    if (!name || !headline) {
      return NextResponse.json({ error: 'Name and headline are required' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('discount_codes')
      .insert({
        name,
        headline,
        code: body.code?.trim() || null,
        image: body.image?.trim() || null,
        image_mode: body.image_mode === 'contain' ? 'contain' : 'cover',
        href: body.href?.trim() || null,
        sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
        active: body.active ?? true
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('API Error (rabatkoder POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — update an existing discount code (body includes id).
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as Partial<DiscountCode>;
    if (!body.id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }
    const name = (body.name ?? '').trim();
    const headline = (body.headline ?? '').trim();
    if (!name || !headline) {
      return NextResponse.json({ error: 'Name and headline are required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from('discount_codes')
      .update({
        name,
        headline,
        code: body.code?.trim() || null,
        image: body.image?.trim() || null,
        image_mode: body.image_mode === 'contain' ? 'contain' : 'cover',
        href: body.href?.trim() || null,
        sort_order: typeof body.sort_order === 'number' ? body.sort_order : 0,
        active: body.active ?? true
      })
      .eq('id', body.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (rabatkoder PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — remove a discount code (?id=…).
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const { error } = await supabaseAdmin.from('discount_codes').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { deleted: true } });
  } catch (error) {
    console.error('API Error (rabatkoder DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
