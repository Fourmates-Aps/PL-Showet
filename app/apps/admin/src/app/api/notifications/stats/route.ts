import { auth } from '@clerk/nextjs/server';
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

export interface NotificationStatsResponse {
  donut: {
    members: number;
    nonMembers: number;
    total: number;
  };
  preferences: {
    new_episode: number;
    promotional: number;
    fixtures_new_round: number;
    fixtures_deadline: number;
    fixtures_before_match_start: number;
    fixtures_correct_result: number;
    fixtures_round_summary: number;
  };
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized - Authentication required' },
        { status: 401 }
      );
    }

    // Fetch members with push tokens (is_member OR is_legacy_member)
    const { count: membersCount, error: membersError } = await supabaseAdmin
      .from('notifications')
      .select('user_id, profiles!inner(is_member, is_legacy_member)', { count: 'exact', head: true })
      .not('expo_push_tokens', 'is', null)
      .or('is_member.eq.true,is_legacy_member.eq.true', { referencedTable: 'profiles' });

    if (membersError) {
      console.error('Error fetching members count:', membersError);
      return NextResponse.json(
        { error: `Failed to fetch members count: ${membersError.message}` },
        { status: 500 }
      );
    }

    // Fetch non-members with push tokens
    const { count: nonMembersCount, error: nonMembersError } = await supabaseAdmin
      .from('notifications')
      .select('user_id, profiles!inner(is_member, is_legacy_member)', { count: 'exact', head: true })
      .not('expo_push_tokens', 'is', null)
      .eq('profiles.is_member', false)
      .eq('profiles.is_legacy_member', false);

    if (nonMembersError) {
      console.error('Error fetching non-members count:', nonMembersError);
      return NextResponse.json(
        { error: `Failed to fetch non-members count: ${nonMembersError.message}` },
        { status: 500 }
      );
    }

    // Fetch preference counts for members with push tokens
    const preferenceFields = [
      'new_episode',
      'promotional',
      'fixtures_new_round',
      'fixtures_deadline',
      'fixtures_before_match_start',
      'fixtures_correct_result',
      'fixtures_round_summary'
    ] as const;

    const preferenceCounts: Record<string, number> = {};

    for (const field of preferenceFields) {
      const { count, error } = await supabaseAdmin
        .from('notifications')
        .select('user_id, profiles!inner(is_member, is_legacy_member)', { count: 'exact', head: true })
        .not('expo_push_tokens', 'is', null)
        .eq(field, true)
        .or('is_member.eq.true,is_legacy_member.eq.true', { referencedTable: 'profiles' });

      if (error) {
        console.error(`Error fetching ${field} count:`, error);
        preferenceCounts[field] = 0;
      } else {
        preferenceCounts[field] = count ?? 0;
      }
    }

    const members = membersCount ?? 0;
    const nonMembers = nonMembersCount ?? 0;

    const response: NotificationStatsResponse = {
      donut: {
        members,
        nonMembers,
        total: members + nonMembers
      },
      preferences: {
        new_episode: preferenceCounts.new_episode ?? 0,
        promotional: preferenceCounts.promotional ?? 0,
        fixtures_new_round: preferenceCounts.fixtures_new_round ?? 0,
        fixtures_deadline: preferenceCounts.fixtures_deadline ?? 0,
        fixtures_before_match_start: preferenceCounts.fixtures_before_match_start ?? 0,
        fixtures_correct_result: preferenceCounts.fixtures_correct_result ?? 0,
        fixtures_round_summary: preferenceCounts.fixtures_round_summary ?? 0
      }
    };

    return NextResponse.json({
      success: true,
      data: response
    });
  } catch (error) {
    console.error('API Error (notifications/stats):', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

