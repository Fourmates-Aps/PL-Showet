-- ============================================================================
-- Add a required "reason" to prediction corrections (accountability): the admin
-- must record why each change was made (e.g. support ticket ref). Stored on the
-- audit log and required by the RPC.
-- ============================================================================

alter table public.fixtures_correction_log add column if not exists reason text;

-- Add a 6-arg version that takes + requires a reason. It coexists with the old
-- 5-arg overload (now unused — the admin API calls this one); left in place to
-- avoid a DROP on production. Safe to drop the 5-arg version later if desired.
create or replace function public.admin_correct_submission(
  _user_id uuid,
  _match_id uuid,
  _home smallint,
  _away smallint,
  _admin_email text,
  _reason text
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
  if coalesce(btrim(_reason), '') = '' then raise exception 'reason required'; end if;
  if _home is null or _away is null or _home < 0 or _away < 0 then raise exception 'invalid score'; end if;
  perform 1 from public.fixtures_matches where id = _match_id;
  if not found then raise exception 'match not found'; end if;

  select home_score, away_score, points into _oh, _oa, _op
  from public.fixtures_submissions where user_id = _user_id and match_id = _match_id;

  insert into public.fixtures_submissions (user_id, match_id, home_score, away_score, points)
  values (_user_id, _match_id, _home, _away, 0)
  on conflict (user_id, match_id)
  do update set home_score = excluded.home_score, away_score = excluded.away_score, updated_at = now();

  perform public.update_submission_points(_match_id);
  perform public.update_fixtures_stats_for_round_by_match_id(_match_id);

  select points into _np from public.fixtures_submissions where user_id = _user_id and match_id = _match_id;

  insert into public.fixtures_correction_log
    (admin_email, user_id, match_id, old_home, old_away, old_points, new_home, new_away, new_points, reason)
  values (_admin_email, _user_id, _match_id, _oh, _oa, _op, _home, _away, _np, btrim(_reason));

  return query select _oh, _oa, _op, _home, _away, _np;
end $$;

revoke all on function public.admin_correct_submission(uuid, uuid, smallint, smallint, text, text) from public, anon, authenticated;
grant execute on function public.admin_correct_submission(uuid, uuid, smallint, smallint, text, text) to service_role;
