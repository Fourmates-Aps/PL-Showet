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

// The four podcast shows shown as browse tiles in the app. Keys and labels must
// stay in sync with the expo app's CATEGORIES (podcasts.web.tsx / oplev-podcasts.web.tsx).
export const PODCAST_CATEGORIES = [
  { key: 'pl', label: 'PL Showet' },
  { key: 'transfer', label: 'Transfer Showet' },
  { key: 'clubhouse', label: 'Clubhouse' },
  { key: 'special', label: 'Specials & Extra' }
] as const;

const CATEGORY_KEYS = PODCAST_CATEGORIES.map((c) => c.key) as readonly string[];

export interface PodcastCategoryCover {
  category: string;
  label: string;
  image: string | null;
}

export interface PodcastCategoryCoversResponse {
  categories: PodcastCategoryCover[];
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

// GET — the four categories, each with its current cover image (if set).
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin
      .from('podcast_category_covers')
      .select('category, image');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const byKey = new Map(
      (data ?? []).map((r: { category: string; image: string | null }) => [r.category, r.image])
    );

    const categories: PodcastCategoryCover[] = PODCAST_CATEGORIES.map((c) => ({
      category: c.key,
      label: c.label,
      image: byKey.get(c.key) ?? null
    }));

    return NextResponse.json({
      success: true,
      data: { categories } satisfies PodcastCategoryCoversResponse
    });
  } catch (error) {
    console.error('API Error (podcast category covers GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — set (or clear) one category's cover image.
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await request.json()) as { category?: string; image?: string | null };
    if (!body.category || !CATEGORY_KEYS.includes(body.category)) {
      return NextResponse.json({ error: 'Valid category is required' }, { status: 400 });
    }

    const image = body.image?.trim() || null;
    if (!image) {
      const { error } = await supabaseAdmin
        .from('podcast_category_covers')
        .delete()
        .eq('category', body.category);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, data: { cleared: true } });
    }

    const { error } = await supabaseAdmin
      .from('podcast_category_covers')
      .upsert(
        { category: body.category, image, updated_at: new Date().toISOString() },
        { onConflict: 'category' }
      );

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, data: { saved: true } });
  } catch (error) {
    console.error('API Error (podcast category covers PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
