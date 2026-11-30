import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Authentication required' },
        { status: 401 }
      );
    }

    const idParam = (await context.params)?.id;
    if (!idParam) {
      return NextResponse.json(
        { error: 'Notification log ID is required' },
        { status: 400 }
      );
    }

    const id = Number(idParam);
    if (!Number.isFinite(id)) {
      return NextResponse.json(
        { error: 'Invalid notification log ID' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from('notifications_logs')
      .select('id, created_at, sent, errors, type, payload')
      .eq('id', id)
      .single();

    if (error) {
      if ((error as any).code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Notification log not found' },
          { status: 404 }
        );
      }
      console.error('Error fetching notification log by ID:', error);
      return NextResponse.json(
        { error: `Failed to fetch notification log: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('API Error (notifications by id):', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


