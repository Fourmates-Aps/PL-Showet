import 'server-only';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * Server-only data layer for the admin "Prediction Corrections" tool. Lets an
 * allowlisted admin fix a user's Fixtures prediction for a match and rescore it,
 * via the admin_correct_submission RPC (which also writes an audit row).
 */

export type FoundUser = { id: string; name: string; email: string };
export type RoundOption = { number: number; starts_at: string };

export type MatchPrediction = {
  matchId: string;
  home: string;
  away: string;
  startsAt: string;
  state: number;
  finished: boolean;
  actualHome: number | null;
  actualAway: number | null;
  predHome: number | null;
  predAway: number | null;
  points: number | null;
  motw: boolean;
};

export type CorrectionResult = {
  oldHome: number | null;
  oldAway: number | null;
  oldPoints: number | null;
  newHome: number;
  newAway: number;
  newPoints: number;
};

// Sportmonks finished states (5/7/8) — a match is scored once it reaches one of these.
const FINISHED_STATES = [5, 7, 8];

export async function getActiveSeason(): Promise<{ id: string; name: string } | null> {
  const { data } = await supabaseAdmin
    .from('fixtures_seasons')
    .select('id, name')
    .eq('active', true)
    .gt('ends_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as { id: string; name: string } | null) ?? null;
}

/** Look up a member by the email stored on their profile (not the Clerk/auth email). */
export async function lookupUser(email: string): Promise<FoundUser | null> {
  const clean = email.trim().toLowerCase();
  if (!clean) return null;
  const { data } = await supabaseAdmin
    .from('profiles')
    .select('id, public_name, full_name, email')
    .ilike('email', clean)
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const row = data as { id: string; public_name: string | null; full_name: string | null; email: string | null };
  return { id: row.id, name: row.public_name || row.full_name || '—', email: row.email || clean };
}

export async function getRounds(seasonId: string): Promise<RoundOption[]> {
  const { data } = await supabaseAdmin
    .from('fixtures_rounds')
    .select('number, starts_at')
    .eq('season_id', seasonId)
    .order('number', { ascending: false });
  return (data as RoundOption[] | null) ?? [];
}

/** Every match in a round + this user's current prediction and points for each. */
export async function getRoundPredictions(userId: string, seasonId: string, roundNumber: number): Promise<MatchPrediction[]> {
  const { data: matches } = await supabaseAdmin
    .from('fixtures_matches')
    .select('id, home, away, starts_at, state, home_score, away_score, motw')
    .eq('season_id', seasonId)
    .eq('round_number', roundNumber)
    .order('starts_at', { ascending: true });
  if (!matches?.length) return [];

  const ids = (matches as { id: string }[]).map((m) => m.id);
  const { data: subs } = await supabaseAdmin
    .from('fixtures_submissions')
    .select('match_id, home_score, away_score, points')
    .eq('user_id', userId)
    .in('match_id', ids);

  const byMatch = new Map<string, { home_score: number; away_score: number; points: number }>();
  (subs ?? []).forEach((s: any) => byMatch.set(s.match_id, s));

  return (matches as any[]).map((m) => {
    const sub = byMatch.get(m.id);
    return {
      matchId: m.id,
      home: m.home,
      away: m.away,
      startsAt: m.starts_at,
      state: m.state,
      finished: FINISHED_STATES.includes(m.state),
      actualHome: m.home_score ?? null,
      actualAway: m.away_score ?? null,
      predHome: sub?.home_score ?? null,
      predAway: sub?.away_score ?? null,
      points: sub?.points ?? null,
      motw: !!m.motw,
    };
  });
}

export async function applyCorrection(
  userId: string,
  matchId: string,
  home: number,
  away: number,
  adminEmail: string,
  reason: string,
): Promise<CorrectionResult> {
  const { data, error } = await supabaseAdmin.rpc('admin_correct_submission', {
    _user_id: userId,
    _match_id: matchId,
    _home: home,
    _away: away,
    _admin_email: adminEmail,
    _reason: reason,
  });
  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as any;
  return {
    oldHome: row?.old_home ?? null,
    oldAway: row?.old_away ?? null,
    oldPoints: row?.old_points ?? null,
    newHome: row?.new_home,
    newAway: row?.new_away,
    newPoints: row?.new_points,
  };
}

export type CorrectionLogEntry = {
  id: string;
  adminEmail: string;
  memberName: string;
  match: string;
  oldHome: number | null;
  oldAway: number | null;
  oldPoints: number | null;
  newHome: number | null;
  newAway: number | null;
  newPoints: number | null;
  reason: string | null;
  createdAt: string;
};

/** Recent corrections for the audit viewer, enriched with member name + match teams. */
export async function recentCorrections(limit = 25): Promise<CorrectionLogEntry[]> {
  const { data: log } = await supabaseAdmin
    .from('fixtures_correction_log')
    .select('id, admin_email, user_id, match_id, old_home, old_away, old_points, new_home, new_away, new_points, reason, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  const rows = (log as any[]) ?? [];
  if (!rows.length) return [];

  const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
  const matchIds = Array.from(new Set(rows.map((r) => r.match_id)));
  const [{ data: profiles }, { data: matches }] = await Promise.all([
    supabaseAdmin.from('profiles').select('id, public_name, full_name').in('id', userIds),
    supabaseAdmin.from('fixtures_matches').select('id, home, away').in('id', matchIds),
  ]);
  const nameById = new Map((profiles ?? []).map((p: any) => [p.id, p.public_name || p.full_name || '—']));
  const matchById = new Map((matches ?? []).map((m: any) => [m.id, `${m.home} – ${m.away}`]));

  return rows.map((r) => ({
    id: r.id,
    adminEmail: r.admin_email,
    memberName: nameById.get(r.user_id) ?? '—',
    match: matchById.get(r.match_id) ?? '—',
    oldHome: r.old_home,
    oldAway: r.old_away,
    oldPoints: r.old_points,
    newHome: r.new_home,
    newAway: r.new_away,
    newPoints: r.new_points,
    reason: r.reason,
    createdAt: r.created_at,
  }));
}
