import { NextRequest, NextResponse } from 'next/server';
import { adminGuard } from '@/lib/adminAuth';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getRevenueCatStatus, grantPromotional, PROMO_DURATIONS, revokePromotional, type PromoDuration } from '@/lib/revenuecat';

export const dynamic = 'force-dynamic';

// POST { action: 'grant', duration } | { action: 'revoke' }
// Grants/revokes a RevenueCat promotional pl_klubben entitlement for the user, then
// syncs profiles.is_member to the resulting live RC status.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await adminGuard();
  if (denied) return denied;

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { action?: string; duration?: string };

  if (body.action === 'grant') {
    const duration = body.duration as PromoDuration;
    if (!PROMO_DURATIONS.includes(duration)) {
      return NextResponse.json({ error: 'Invalid duration' }, { status: 400 });
    }
    const res = await grantPromotional(id, duration);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 502 });

    // A promo entitlement is durable; set is_member immediately so the app reflects it
    // without waiting for the webhook. The nightly resync keeps it true while granted.
    await supabaseAdmin.from('profiles').update({ is_member: true, updated_at: new Date().toISOString() }).eq('id', id);
    const revenueCat = await getRevenueCatStatus(id);
    return NextResponse.json({ ok: true, revenueCat });
  }

  if (body.action === 'revoke') {
    const res = await revokePromotional(id);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: 502 });

    // Reconcile is_member to whatever entitlement remains (false if this was the only one).
    const revenueCat = await getRevenueCatStatus(id);
    await supabaseAdmin
      .from('profiles')
      .update({ is_member: revenueCat.active, updated_at: new Date().toISOString() })
      .eq('id', id);
    return NextResponse.json({ ok: true, revenueCat });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
