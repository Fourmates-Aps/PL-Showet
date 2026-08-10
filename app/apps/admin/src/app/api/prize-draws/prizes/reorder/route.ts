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

// POST — reorder the scheduled-prize queue. Body: { order: string[] } (scheduled
// prize ids, in the desired draw order). Reassigns each to a consecutive Monday.
export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = (await request.json()) as { order?: string[] };
    const order = body.order;
    if (!Array.isArray(order) || order.length === 0) {
      return NextResponse.json({ error: 'order (array of prize ids) is required' }, { status: 400 });
    }

    // Assign the upcoming Monday, +1 week, +2 weeks… to each scheduled prize in order.
    const results = await Promise.all(
      order.map((id, i) =>
        supabaseAdmin
          .from('prizes')
          .update({ draw_time: mondayNoonCopenhagen(i) })
          .eq('id', id)
          .eq('status', 'scheduled')
      )
    );

    const failed = results.find((r) => r.error);
    if (failed?.error) return NextResponse.json({ error: failed.error.message }, { status: 500 });

    return NextResponse.json({ success: true, data: { reordered: true } });
  } catch (error) {
    console.error('API Error (prizes reorder POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
