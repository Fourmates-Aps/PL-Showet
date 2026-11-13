-- ============================================================================
-- Admin tool: correct a user's Fixtures prediction + rescore, as one atomic RPC.
-- Encapsulates the manual pipeline support used to run by hand (upsert submission →
-- update_submission_points → update_fixtures_stats_for_round_by_match_id), plus an
-- audit row. Service-role only; the admin UI calls it behind an ADMIN_EMAILS gate.
--
-- NOTE: deliberately does NOT call process_match_after_update — its final step,
-- refresh_leaderboards(), references a materialized view (public.fixtures_leaderboard)
-- that was dropped, so it errors on every call. The app reads fixtures_stats directly,
-- which the two component functions here keep current.
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.fixtures_correction_log (
  id          uuid primary key default gen_random_uuid(),
  admin_email text not null,
  user_id     uuid not null,
  match_id    uuid not null,
  old_home    smallint,
  old_away    smallint,
  old_points  int,
  new_home    smallint,
  new_away    smallint,
  new_points  int,
  created_at  timestamptz not null default now()
);
create index if not exists fixtures_correction_log_created_idx on public.fixtures_correction_log (created_at desc);

-- No RLS policy → readable/writable only by service_role (the admin API).
alter table public.fixtures_correction_log enable row level security;

create or replace function public.admin_correct_submission(
  _user_id uuid,
  _match_id uuid,
  _home smallint,
  _away smallint,
  _admin_email text
)
returns table (old_home smallint, old_away smallint, old_points int, new_home smallint, new_away smallint, new_points int)
language plpgsql
security definer
set search_path = public
as $$
declare
  _oh smallint; _oa smallint; _op int; _np int;
begin
  if coalesce(_admin_email, '') = '' then raise exception 'admin_email required'; end if;
  if _home is null or _away is null or _home < 0 or _away < 0 then raise exception 'invalid score'; end if;
  perform 1 from public.fixtures_matches where id = _match_id;
  if not found then raise exception 'match not found'; end if;

  -- Previous state (for the audit row); may be null if the user had no pick yet.
  select home_score, away_score, points into _oh, _oa, _op
  from public.fixtures_submissions where user_id = _user_id and match_id = _match_id;

  -- Upsert the prediction. service_role is exempt from ignore_points_upsert, but points
  -- are authoritatively recomputed below regardless.
  insert into public.fixtures_submissions (user_id, match_id, home_score, away_score, points)
  values (_user_id, _match_id, _home, _away, 0)
  on conflict (user_id, match_id)
  do update set home_score = excluded.home_score, away_score = excluded.away_score, updated_at = now();

  -- Rescore from the real result + rebuild this round's stats (what the app reads).
  perform public.update_submission_points(_match_id);
  perform public.update_fixtures_stats_for_round_by_match_id(_match_id);

  select points into _np from public.fixtures_submissions where user_id = _user_id and match_id = _match_id;

  insert into public.fixtures_correction_log
    (admin_email, user_id, match_id, old_home, old_away, old_points, new_home, new_away, new_points)
  values (_admin_email, _user_id, _match_id, _oh, _oa, _op, _home, _away, _np);

  return query select _oh, _oa, _op, _home, _away, _np;
end $$;

revoke all on function public.admin_correct_submission(uuid, uuid, smallint, smallint, text) from public, anon, authenticated;
grant execute on function public.admin_correct_submission(uuid, uuid, smallint, smallint, text) to service_role;
