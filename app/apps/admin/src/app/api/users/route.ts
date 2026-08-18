import { NextRequest, NextResponse } from 'next/server';
import { adminGuard } from '@/lib/adminAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import type { MembershipFilter, UserRow } from '@/features/users/types';

export const dynamic = 'force-dynamic';

const LIST_COLUMNS =
  'id, full_name, public_name, username, email, avatar_url, is_member, is_legacy_member, fan_of, created_at';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Strip characters that would break a PostgREST or()/ilike filter. */
const sanitize = (q: string) => q.replace(/[,()*%]/g, ' ').trim();

export async function GET(req: NextRequest) {
  const denied = await adminGuard();
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const rawQuery = (searchParams.get('query') ?? '').trim();
  const query = sanitize(rawQuery);
  const filter = (searchParams.get('filter') ?? 'all') as MembershipFilter;
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '25', 10) || 25));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let q = supabaseAdmin
    .from('profiles')
    .select(LIST_COLUMNS, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (query) {
    // Exact id match when the search looks like a uuid, else fuzzy across text fields.
    if (UUID_RE.test(rawQuery)) {
      q = q.eq('id', rawQuery);
    } else {
      q = q.or(
        `full_name.ilike.%${query}%,username.ilike.%${query}%,public_name.ilike.%${query}%,email.ilike.%${query}%`,
      );
    }
  }

  switch (filter) {
    case 'member':
      q = q.or('is_member.eq.true,is_legacy_member.eq.true');
      break;
    case 'free':
      q = q.eq('is_member', false).eq('is_legacy_member', false);
      break;
    case 'revenuecat':
      q = q.eq('is_member', true);
      break;
    case 'legacy':
      q = q.eq('is_legacy_member', true);
      break;
    default:
      break;
  }

  const { data, error, count } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    rows: (data ?? []) as unknown as UserRow[],
    total: count ?? 0,
    page,
    pageSize,
  });
}
