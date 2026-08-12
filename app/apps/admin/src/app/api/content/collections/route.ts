import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey =
  process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

// Untyped on purpose: collections.sort_order is added by a migration that may
// not be in the generated types yet, and the app's generated types aren't
// wired into the admin Supabase client.
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

// A podcast category IS a `collections` row.
export interface PodcastCategory {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  featured: boolean;
  sort_order: number;
}

export interface PodcastCategoriesResponse {
  categories: PodcastCategory[];
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// Build a URL-safe slug id from a display name.
function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '') // strip accents
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'category'
  );
}

// Ensure the generated slug id doesn't collide with an existing collection.
async function uniqueId(base: string): Promise<string> {
  const { data } = await supabaseAdmin
    .from('collections')
    .select('id')
    .ilike('id', `${base}%`);
  const taken = new Set((data ?? []).map((r: { id: string }) => r.id));
  if (!taken.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base}-${i}`;
    if (!taken.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}`;
}

// GET — every category (collection), ordered for the browse tiles.
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('collections')
      .select('id, name, description, image, featured, sort_order')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const categories: PodcastCategory[] = (data ?? []).map(
      (r: {
        id: string;
        name: string | null;
        description: string | null;
        image: string | null;
        featured: boolean | null;
        sort_order: number | null;
      }) => ({
        id: r.id,
        name: r.name ?? '',
        description: r.description ?? null,
        image: r.image ?? null,
        featured: !!r.featured,
        sort_order: r.sort_order ?? 0
      })
    );

    return NextResponse.json({
      success: true,
      data: { categories } satisfies PodcastCategoriesResponse
    });
  } catch (error) {
    console.error('API Error (categories GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST — create a category.
export async function POST(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      name?: string;
      description?: string | null;
      image?: string | null;
      featured?: boolean;
      sort_order?: number;
    };

    const name = body.name?.trim();
    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const id = await uniqueId(slugify(name));

    const { data, error } = await supabaseAdmin
      .from('collections')
      .insert({
        id,
        name,
        description: body.description?.trim() || null,
        image: body.image?.trim() || null,
        featured: !!body.featured,
        sort_order: Number.isFinite(body.sort_order) ? Number(body.sort_order) : 0
      })
      .select('id')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { id: data?.id } });
  } catch (error) {
    console.error('API Error (categories POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — update a category's editable fields (id stays stable).
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as {
      id?: string;
      name?: string;
      description?: string | null;
      image?: string | null;
      featured?: boolean;
      sort_order?: number;
    };

    if (!body.id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }
    if (body.name !== undefined && !body.name.trim()) {
      return NextResponse.json({ error: 'Name cannot be empty' }, { status: 400 });
    }

    const update: Record<string, unknown> = {};
    if (body.name !== undefined) update.name = body.name.trim();
    if (body.description !== undefined) update.description = body.description?.trim() || null;
    if (body.image !== undefined) update.image = body.image?.trim() || null;
    if (body.featured !== undefined) update.featured = !!body.featured;
    if (body.sort_order !== undefined) update.sort_order = Number(body.sort_order) || 0;

    const { error } = await supabaseAdmin.from('collections').update(update).eq('id', body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (categories PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — remove a category (?id=). The content FK is ON DELETE SET DEFAULT,
// so any episodes in it are automatically unassigned (they fall out of every
// browse tile) rather than blocking the delete.
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'id is required' }, { status: 400 });
    }

    const { count } = await supabaseAdmin
      .from('content')
      .select('id', { head: true, count: 'exact' })
      .eq('collection', id);

    const { error } = await supabaseAdmin.from('collections').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { deleted: true, unassigned: count ?? 0 } });
  } catch (error) {
    console.error('API Error (categories DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
