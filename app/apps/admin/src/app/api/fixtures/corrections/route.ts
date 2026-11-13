import { NextRequest, NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { z } from 'zod';
import { adminGuard } from '@/lib/adminAuth';
import { applyCorrection, getActiveSeason, getRoundPredictions, getRounds, lookupUser, recentCorrections } from '@/lib/fixtures-corrections';

// GET ?log=1             → { log }  (recent corrections)
// GET ?email=…           → { user, season, rounds }
// GET ?userId=…&round=N  → { predictions }
export async function GET(request: NextRequest) {
  const denied = await adminGuard();
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const email = searchParams.get('email');
  const userId = searchParams.get('userId');
  const round = searchParams.get('round');

  try {
    if (searchParams.get('log')) {
      const log = await recentCorrections(25);
      return NextResponse.json({ log });
    }

    const season = await getActiveSeason();
    if (!season) return NextResponse.json({ error: 'Ingen aktiv sæson' }, { status: 400 });

    if (userId && round) {
      const predictions = await getRoundPredictions(userId, season.id, Number(round));
      return NextResponse.json({ predictions });
    }

    if (email) {
      const user = await lookupUser(email);
      if (!user) return NextResponse.json({ error: 'Bruger ikke fundet' }, { status: 404 });
      const rounds = await getRounds(season.id);
      return NextResponse.json({ user, season, rounds });
    }

    return NextResponse.json({ error: 'Angiv email eller userId+round' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Fejl' }, { status: 500 });
  }
}

const bodySchema = z.object({
  userId: z.string().uuid(),
  matchId: z.string().uuid(),
  home: z.number().int().min(0).max(99),
  away: z.number().int().min(0).max(99),
  reason: z.string().trim().min(1).max(500),
});

// POST { userId, matchId, home, away, reason } → apply correction + rescore
export async function POST(request: NextRequest) {
  const denied = await adminGuard();
  if (denied) return denied;

  const admin = await currentUser();
  const adminEmail = admin?.emailAddresses?.[0]?.emailAddress ?? '';
  if (!adminEmail) return NextResponse.json({ error: 'Admin-email mangler' }, { status: 403 });

  let parsed;
  try {
    parsed = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: 'Ugyldige data' }, { status: 400 });
  }

  try {
    const result = await applyCorrection(parsed.userId, parsed.matchId, parsed.home, parsed.away, adminEmail, parsed.reason);
    return NextResponse.json({ result });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Kunne ikke rette' }, { status: 500 });
  }
}
