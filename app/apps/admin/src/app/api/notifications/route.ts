import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { publicClubSchema } from 'auth/supabase/database.schemas';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(request: NextRequest) {
  try {
    // Verify user authentication
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('perPage') || '50', 20);

    const offset = (page - 1) * limit;

    const { data, error, count } = await supabaseAdmin
      .from('notifications_logs')
      .select('id, created_at, sent, errors, type', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error fetching notifications logs (API):', error);
      return NextResponse.json(
        { error: `Failed to fetch notifications logs: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: data ?? [],
      total: count ?? 0,
      page,
      limit
    });
  } catch (error) {
    console.error('API Error (notifications):', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Validate request body
    const { z } = await import('zod');
    const schema = z.object({
      // Optional: omit to broadcast to everyone in the audience regardless of
      // their notification-preference toggles.
      type: z.union([z.literal('new_episode'), z.literal('promotional')]).optional(),
      // Membership audience: everyone, paying members, or free users.
      audience: z.union([z.literal('all'), z.literal('paid'), z.literal('free')]).optional().default('all'),
      title: z.string().min(1, 'Title is required').max(25, 'Max 25 characters'),
      body: z.string().min(1, 'Body is required').max(120, 'Max 120 characters'),
      data: z.record(z.string(), z.any()).optional().default({}),
      club: publicClubSchema.optional(),
    });

    const parsed = schema.parse(body);

    const functionUrl = 'https://cbcjdibvxujfpdkqnpsz.supabase.co/functions/v1/send-custom-notification';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };

    // Forward cron secret if configured (required in non-development on the function side)
    if (process.env.CRON_SECRET) {
      headers['x-cron-secret'] = process.env.CRON_SECRET;
    }

    // Optionally include service role bearer which many functions expect
    if (supabaseServiceKey) {
      headers['Authorization'] = `Bearer ${supabaseServiceKey}`;
    }

    const res = await fetch(functionUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(parsed),
      cache: 'no-store'
    });

    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      // response wasn't JSON; return text as message
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: (json as any)?.message || text || 'Failed to send notification' },
        { status: res.status || 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: json ?? { message: 'Notification request sent' }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('API Error (notifications POST):', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

