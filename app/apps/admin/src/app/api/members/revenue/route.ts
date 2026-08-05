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

const RC_API_KEY = process.env.REVENUECAT_API_KEY; // v2 secret key (sk_...)
const RC_PROJECT_ID = process.env.REVENUECAT_PROJECT_ID;

export interface RevenueResponse {
  // RevenueCat (going-forward provider)
  revenueCatConfigured: boolean;
  revenueCatError: string | null;
  currency: string | null; // RevenueCat display currency / unit
  revenueCatMrr: number | null; // monthly recurring revenue
  revenueCatActiveSubs: number | null;
  revenueCat28dRevenue: number | null;
  // Legacy (Reepay) — summed from legacy_subscriptions
  legacyMrr: number; // sum of active legacy subscription amounts
  legacyActive: number;
  legacyAmountsSynced: boolean; // false when every amount is still 0 (sync not enabled)
}

interface RcMetric {
  id?: string;
  slug?: string;
  value?: number;
  unit?: string;
}

async function fetchRevenueCat(): Promise<
  Pick<RevenueResponse, 'revenueCatConfigured' | 'revenueCatError' | 'currency' | 'revenueCatMrr' | 'revenueCatActiveSubs' | 'revenueCat28dRevenue'>
> {
  if (!RC_API_KEY || !RC_PROJECT_ID) {
    return {
      revenueCatConfigured: false,
      revenueCatError: null,
      currency: null,
      revenueCatMrr: null,
      revenueCatActiveSubs: null,
      revenueCat28dRevenue: null
    };
  }

  try {
    const res = await fetch(
      `https://api.revenuecat.com/v2/projects/${RC_PROJECT_ID}/metrics/overview`,
      {
        headers: { Authorization: `Bearer ${RC_API_KEY}`, Accept: 'application/json' },
        cache: 'no-store'
      }
    );

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      return {
        revenueCatConfigured: true,
        revenueCatError: `RevenueCat API ${res.status}: ${text.slice(0, 200)}`,
        currency: null,
        revenueCatMrr: null,
        revenueCatActiveSubs: null,
        revenueCat28dRevenue: null
      };
    }

    const json = (await res.json()) as { metrics?: RcMetric[] };
    const metrics = json.metrics ?? [];
    const byId = (id: string) => metrics.find((m) => m.id === id || m.slug === id);

    const mrr = byId('mrr');
    const activeSubs = byId('active_subscriptions');
    const revenue = byId('revenue');

    return {
      revenueCatConfigured: true,
      revenueCatError: null,
      currency: mrr?.unit ?? revenue?.unit ?? null,
      revenueCatMrr: mrr?.value ?? null,
      revenueCatActiveSubs: activeSubs?.value ?? null,
      revenueCat28dRevenue: revenue?.value ?? null
    };
  } catch (e) {
    return {
      revenueCatConfigured: true,
      revenueCatError: e instanceof Error ? e.message : 'RevenueCat request failed',
      currency: null,
      revenueCatMrr: null,
      revenueCatActiveSubs: null,
      revenueCat28dRevenue: null
    };
  }
}

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [rc, legacyRes] = await Promise.all([
      fetchRevenueCat(),
      supabaseAdmin
        .from('legacy_subscriptions')
        .select('amount')
        .eq('state', 'active')
    ]);

    if (legacyRes.error) {
      return NextResponse.json(
        { error: `Failed to fetch legacy subscriptions: ${legacyRes.error.message}` },
        { status: 500 }
      );
    }

    const legacyRows = legacyRes.data ?? [];
    const legacyMrr = legacyRows.reduce((acc, r) => acc + (Number(r.amount) || 0), 0);

    const response: RevenueResponse = {
      ...rc,
      legacyMrr,
      legacyActive: legacyRows.length,
      legacyAmountsSynced: legacyRows.some((r) => (Number(r.amount) || 0) > 0)
    };

    return NextResponse.json({ success: true, data: response });
  } catch (error) {
    console.error('API Error (members/revenue):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
