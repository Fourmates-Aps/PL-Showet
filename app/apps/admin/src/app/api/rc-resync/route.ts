import { NextRequest, NextResponse } from 'next/server';
import { adminGuard } from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

// Server-side proxy that triggers the rc-resync-members edge function on demand from the
// admin UI. The cron secret + the gateway JWT stay server-side; only allowlisted admins
// can invoke it (adminGuard). The same function also runs automatically nightly via pg_cron.
export async function POST(req: NextRequest) {
  const denied = await adminGuard();
  if (denied) return denied;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cronSecret = process.env.CRON_SECRET;
  // The functions gateway (verify_jwt) needs a valid Supabase JWT; cronGuard needs the
  // cron secret. Service-role JWT satisfies the gateway.
  const jwt = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl) return NextResponse.json({ error: 'Missing NEXT_PUBLIC_SUPABASE_URL' }, { status: 500 });
  if (!cronSecret) return NextResponse.json({ error: 'Missing CRON_SECRET (set it in the admin env)' }, { status: 500 });
  if (!jwt) return NextResponse.json({ error: 'Missing Supabase JWT for the functions gateway' }, { status: 500 });

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const clampInt = (v: unknown, def: number, min: number, max: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.trunc(n))) : def;
  };

  const payload = {
    dryRun: b.dryRun !== false, // default true (safe)
    downgrade: b.downgrade !== false, // default true
    fullScan: b.fullScan === true,
    limit: clampInt(b.limit, 1000, 1, 5000),
    after: typeof b.after === 'string' && b.after ? b.after : null,
    userIds: Array.isArray(b.userIds)
      ? (b.userIds as unknown[]).map(String).map((s) => s.trim()).filter(Boolean).slice(0, 500)
      : null,
  };

  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/rc-resync-members`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${jwt}`,
        'x-cron-secret': cronSecret,
      },
      body: JSON.stringify(payload),
    });

    const text = await res.text();
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      json = { error: text || `Edge function returned ${res.status}` };
    }
    return NextResponse.json(json, { status: res.ok ? 200 : res.status || 502 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Failed to reach edge function' }, { status: 502 });
  }
}
