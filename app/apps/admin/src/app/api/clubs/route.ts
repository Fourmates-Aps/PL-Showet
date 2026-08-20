import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * Clubs — the teams the app knows, their brand colours and which league they sit in.
 *
 * These used to be a hardcoded map inside the mobile app plus a second copy in this
 * dashboard, which made recolouring a kit or adding a promoted side a code change and
 * an App Store release. They are rows in `public.clubs` now, and this route is how they
 * are edited.
 *
 * Reads are open to any signed-in dashboard user; writes go through the service-role
 * client because `public.clubs` grants writes to nobody else — the app can only read.
 */

export interface ClubRecord {
  code: string;
  name: string;
  long_name: string;
  league: 'premier_league' | 'championship' | null;
  background_from: string;
  background_to: string;
  foreground: string;
  submission: string | null;
  background_opacity: number | null;
  sort_order: number;
  active: boolean;
  /** How many members support this club — a club with supporters cannot be deleted. */
  supporters?: number;
}

export interface ClubsResponse {
  clubs: ClubRecord[];
}

async function requireAuth() {
  const { userId } = await auth();
  return !!userId;
}

const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const CODE = /^[A-Z]{2,4}$/;
const LEAGUES = ['premier_league', 'championship'];

/**
 * Rejects anything the app would render badly, rather than trusting the form.
 *
 * Colours especially: an invalid hex reaches a gradient in the app and paints a club
 * tile transparent, which is far harder to trace from a bug report than a validation
 * error is here.
 */
function validate(body: Record<string, unknown>, { requireCode }: { requireCode: boolean }) {
  const errors: string[] = [];

  if (requireCode && !CODE.test(String(body.code ?? ''))) {
    errors.push('Code must be 2-4 uppercase letters, e.g. QPR');
  }
  for (const field of ['name', 'long_name'] as const) {
    if (body[field] !== undefined && !String(body[field] ?? '').trim()) {
      errors.push(`${field} cannot be empty`);
    }
  }
  for (const field of ['background_from', 'background_to', 'foreground'] as const) {
    if (body[field] !== undefined && !HEX.test(String(body[field] ?? ''))) {
      errors.push(`${field} must be a hex colour like #EF0107`);
    }
  }
  if (body.submission != null && String(body.submission) !== '' && !HEX.test(String(body.submission))) {
    errors.push('submission must be a hex colour like #a70106');
  }
  if (body.league != null && body.league !== '' && !LEAGUES.includes(String(body.league))) {
    errors.push(`league must be one of ${LEAGUES.join(', ')}`);
  }
  if (body.background_opacity != null && body.background_opacity !== '') {
    const n = Number(body.background_opacity);
    if (!Number.isFinite(n) || n < 0 || n > 1) errors.push('background_opacity must be between 0 and 1');
  }

  return errors;
}

/** An empty form field means "none", not an empty string. */
function blankToNull(value: unknown) {
  const trimmed = typeof value === 'string' ? value.trim() : value;
  return trimmed === '' || trimmed === undefined ? null : trimmed;
}

// GET — every club, with a count of how many members support each.
export async function GET() {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data, error } = await supabaseAdmin.from('clubs').select('*').order('sort_order', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    /* Supporter counts come from the same view the members dashboard uses, so the
       numbers agree wherever they appear. It is also what tells an admin whether a
       club can be deleted outright or only retired. */
    const { data: counts } = await supabaseAdmin.from('admin_stats_profiles_fan_of').select('club, total_profiles');
    const byClub = new Map(
      (counts ?? []).map((row: { club: string; total_profiles: number }) => [row.club, Number(row.total_profiles)])
    );

    const clubs = ((data ?? []) as ClubRecord[]).map((club) => ({
      ...club,
      supporters: byClub.get(club.code) ?? 0
    }));

    return NextResponse.json({ success: true, data: { clubs } satisfies ClubsResponse });
  } catch (error) {
    console.error('API Error (clubs GET):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST — add a club the app has never shipped, e.g. a promoted side.
export async function POST(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const errors = validate(body, { requireCode: true });
    if (errors.length) return NextResponse.json({ error: errors.join('. ') }, { status: 400 });

    const { data, error } = await supabaseAdmin
      .from('clubs')
      .insert({
        code: String(body.code).toUpperCase(),
        name: String(body.name).trim(),
        long_name: String(body.long_name).trim(),
        league: blankToNull(body.league),
        background_from: body.background_from,
        background_to: body.background_to,
        foreground: body.foreground,
        submission: blankToNull(body.submission),
        background_opacity: blankToNull(body.background_opacity) == null ? null : Number(body.background_opacity),
        sort_order: Number(body.sort_order ?? 0),
        active: body.active ?? true
      })
      .select()
      .single();

    if (error) {
      // The club code is the primary key, so a unique violation is always that.
      const isDuplicate = error.code === '23505';
      return NextResponse.json(
        { error: isDuplicate ? `Club code ${String(body.code).toUpperCase()} already exists` : error.message },
        { status: isDuplicate ? 409 : 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('API Error (clubs POST):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — edit one club. The code identifies the row and is never changed here: it is
// what every profile, fixture and submission refers to.
export async function PUT(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const code = String(body.code ?? '').toUpperCase();
    if (!CODE.test(code)) return NextResponse.json({ error: 'Missing club code' }, { status: 400 });

    const errors = validate(body, { requireCode: false });
    if (errors.length) return NextResponse.json({ error: errors.join('. ') }, { status: 400 });

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    for (const field of ['name', 'long_name', 'background_from', 'background_to', 'foreground'] as const) {
      if (body[field] !== undefined) patch[field] = String(body[field]).trim();
    }
    if (body.league !== undefined) patch.league = blankToNull(body.league);
    if (body.submission !== undefined) patch.submission = blankToNull(body.submission);
    if (body.background_opacity !== undefined) {
      patch.background_opacity = blankToNull(body.background_opacity) == null ? null : Number(body.background_opacity);
    }
    if (body.sort_order !== undefined) patch.sort_order = Number(body.sort_order);
    if (body.active !== undefined) patch.active = !!body.active;

    const { data, error } = await supabaseAdmin.from('clubs').update(patch).eq('code', code).select().single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: `No club with code ${code}` }, { status: 404 });

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('API Error (clubs PUT):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — only for a club nobody supports. Anything else must be retired instead
// (active = false), which hides it from the team picker while every existing
// supporter keeps their badge, their colours and their history.
export async function DELETE(request: Request) {
  try {
    if (!(await requireAuth())) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const code = new URL(request.url).searchParams.get('code')?.toUpperCase() ?? '';
    if (!CODE.test(code)) return NextResponse.json({ error: 'Missing club code' }, { status: 400 });

    const { error } = await supabaseAdmin.from('clubs').delete().eq('code', code);

    if (error) {
      /* profiles.fan_of references clubs.code ON DELETE RESTRICT, so the database
         refuses this the moment anyone supports the club. Say what to do instead
         rather than surfacing a raw foreign-key error. */
      if (error.code === '23503') {
        return NextResponse.json(
          {
            error: `${code} has supporters and cannot be deleted. Retire it instead — it disappears from the team picker but keeps working for everyone who already supports it.`
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('API Error (clubs DELETE):', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
