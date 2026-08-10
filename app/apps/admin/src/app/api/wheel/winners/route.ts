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

export interface WheelWinner {
  id: string;
  created_at: string;
  segment_label: string;
  full_name: string | null;
  fan_of: string | null;
  email: string | null;
}

// GET — recent winning spins with the member's details, for follow-up.
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { data, error } = await supabaseAdmin
      .from('wheel_spins')
      .select('id, created_at, segment_label, email, profiles!inner(full_name, fan_of, email)')
      .eq('is_win', true)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Prefer the email captured on the spin (from auth.users); fall back to profiles.
    const winners: WheelWinner[] = (data ?? []).map((row: any) => ({
      id: row.id,
      created_at: row.created_at,
      segment_label: row.segment_label,
      full_name: row.profiles?.full_name ?? null,
      fan_of: row.profiles?.fan_of ?? null,
      email: row.email || row.profiles?.email || null
    }));

    return NextResponse.json({ success: true, data: { winners } });
  } catch (error) {
    console.error('API Error (wheel winners GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
