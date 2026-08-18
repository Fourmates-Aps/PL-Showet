import { NextRequest, NextResponse } from 'next/server';
import { adminGuard } from '@/lib/adminAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getRevenueCatStatus } from '@/lib/revenuecat';
import type { UserDetail, UserUpdate } from '@/features/users/types';

export const dynamic = 'force-dynamic';

const DETAIL_COLUMNS =
  'id, full_name, public_name, username, email, avatar_url, is_member, is_legacy_member, fan_of, created_at, birth_year, fan_since, updated_at, legacy_uid, migrated, followers, following';

// Only these columns may be written from the admin UI.
const ALLOWED_FIELDS: (keyof UserUpdate)[] = [
  'full_name',
  'public_name',
  'username',
  'email',
  'fan_of',
  'birth_year',
  'is_member',
  'is_legacy_member',
];

const countFor = async (table: string, column: string, id: string): Promise<number> => {
  const { count } = await supabaseAdmin.from(table).select('*', { count: 'exact', head: true }).eq(column, id);
  return count ?? 0;
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;

  const { id } = await params;

  const { data: profile, error } = await supabaseAdmin.from('profiles').select(DETAIL_COLUMNS).eq('id', id).single();
  if (error || !profile) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const [{ data: legacy }, revenueCat, fixturesSubmissions, drawWins] = await Promise.all([
    supabaseAdmin
      .from('legacy_subscriptions')
      .select('state, renewing, start_date, next_period_start_date, renewals')
      .eq('user_id', id)
      .maybeSingle(),
    getRevenueCatStatus(id),
    countFor('fixtures_submissions', 'user_id', id),
    countFor('draw_results', 'winner_user_id', id),
  ]);

  const p = profile as Record<string, unknown>;
  const detail: UserDetail = {
    profile: profile as UserDetail['profile'],
    legacy: (legacy as UserDetail['legacy']) ?? null,
    revenueCat,
    activity: {
      fixturesSubmissions,
      drawWins,
      followers: Number(p.followers ?? 0),
      following: Number(p.following ?? 0),
    },
  };

  return NextResponse.json(detail);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const update: Record<string, unknown> = {};
  for (const key of ALLOWED_FIELDS) {
    if (!(key in body)) continue;
    const value = body[key];
    if (key === 'is_member' || key === 'is_legacy_member') {
      update[key] = Boolean(value);
    } else if (key === 'birth_year') {
      const n = value === null || value === '' ? null : Number(value);
      if (n !== null && !Number.isFinite(n)) {
        return NextResponse.json({ error: 'birth_year must be a number' }, { status: 400 });
      }
      update[key] = n;
    } else {
      // Nullable text fields: treat empty string as null.
      const s = typeof value === 'string' ? value.trim() : value;
      update[key] = s === '' ? null : s;
    }
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: 'No updatable fields provided' }, { status: 400 });
  }

  update.updated_at = new Date().toISOString();

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update(update)
    .eq('id', id)
    .select(DETAIL_COLUMNS)
    .single();

  if (error) {
    // 23505 = unique_violation (e.g. username/email already taken).
    const status = (error as { code?: string }).code === '23505' ? 409 : 400;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json({ profile: data });
}
